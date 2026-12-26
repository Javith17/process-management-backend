import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UUID } from 'crypto';
import { DeleteByIdDto } from 'src/dto/admin.dto';
import { Pagination } from 'src/dto/pagination.dto';
import {
    CreateBudgetCapDto, CreateFinanceCategoryDto, CreatePaymentDto, CreateReceiptDto,
    FinanceTransactionFilterDto, RecordAutoTransactionParams, UpdateBudgetCapDto, UpdateFinanceCategoryDto
} from 'src/dto/finance.dto';
import { FinanceCategoryEntity } from 'src/model/finance_category.entity';
import { FinanceBudgetCapEntity } from 'src/model/finance_budget_cap.entity';
import { FinanceTransactionEntity } from 'src/model/finance_transaction.entity';
import { VendorEntity } from 'src/model/vendor.entity';
import { SupplierEntity } from 'src/model/supplier.entity';
import { CustomerEntity } from 'src/model/customer.entity';
import { OrderConfirmationEntity } from 'src/model/order_confirmation.entity';

@Injectable()
export class FinanceService {
    constructor(
        @InjectRepository(FinanceCategoryEntity) private categoryRepo: Repository<FinanceCategoryEntity>,
        @InjectRepository(FinanceBudgetCapEntity) private budgetCapRepo: Repository<FinanceBudgetCapEntity>,
        @InjectRepository(FinanceTransactionEntity) private transactionRepo: Repository<FinanceTransactionEntity>,
        @InjectRepository(VendorEntity) private vendorRepo: Repository<VendorEntity>,
        @InjectRepository(SupplierEntity) private supplierRepo: Repository<SupplierEntity>,
        @InjectRepository(CustomerEntity) private customerRepo: Repository<CustomerEntity>,
        @InjectRepository(OrderConfirmationEntity) private orderConfirmationRepo: Repository<OrderConfirmationEntity>,
    ) { }

    // ---------------- Category master ----------------

    async createCategory(dto: CreateFinanceCategoryDto) {
        const existing = await this.categoryRepo.find({
            where: { is_active: true, category_name: dto.category_name }
        })
        if (existing.length > 0) {
            return { message: "Category already exists" }
        }
        const newCategory = this.categoryRepo.create({
            category_name: dto.category_name,
            type: dto.type || 'Both'
        })
        await this.categoryRepo.save(newCategory)
        return { message: "Category created successfully" }
    }

    async updateCategory(dto: UpdateFinanceCategoryDto) {
        const query = this.categoryRepo.createQueryBuilder('category')
            .where('category.is_active = :isActive', { isActive: true })
            .andWhere('LOWER(category.category_name) = LOWER(:categoryName)', { categoryName: dto.category_name })
            .andWhere('category.id::text != :id', { id: dto.id })

        const duplicate = await query.getMany()
        if (duplicate.length > 0) {
            return { message: "Category already exists" }
        }

        await this.categoryRepo.createQueryBuilder()
            .update(FinanceCategoryEntity)
            .set({ category_name: dto.category_name, type: dto.type || 'Both' })
            .where('id::VARCHAR = :id', { id: dto.id })
            .execute()

        return { message: "Category updated successfully" }
    }

    async getCategoryList(pagination: Pagination & { type?: string }) {
        let query = this.categoryRepo.createQueryBuilder('category')
            .where({ is_active: true })

        if (pagination?.type) {
            query = query.andWhere('(category.type = :type OR category.type = :both)', { type: pagination.type, both: 'Both' })
        }

        if (pagination?.search) {
            query = query.andWhere('LOWER(category.category_name) LIKE :categoryName', { categoryName: `%${pagination.search.toLowerCase()}%` })
        }

        if (pagination?.page) {
            query = query.limit(pagination.limit).offset((pagination.page - 1) * pagination.limit)
        }

        const [list, count] = await query.getManyAndCount()
        return { list, count }
    }

    async deleteCategory(dto: DeleteByIdDto) {
        const category = await this.categoryRepo.findOne({ where: { id: dto.id as UUID } })
        if (!category) {
            return { message: "Category not found" }
        }
        if (category.is_system) {
            return { message: "System category cannot be deleted" }
        }
        await this.categoryRepo.update(dto.id as UUID, { is_active: false } as Partial<FinanceCategoryEntity>)
        return { message: "Category deleted successfully" }
    }

    // ---------------- Budget cap master ----------------

    private async assertNoOverlap(from_date: string, to_date: string, excludeId?: string) {
        let query = this.budgetCapRepo.createQueryBuilder('cap')
            .where('cap.is_active = :isActive', { isActive: true })
            .andWhere('cap.from_date <= :to AND cap.to_date >= :from', { to: to_date, from: from_date })

        if (excludeId) {
            query = query.andWhere('cap.id::text != :id', { id: excludeId })
        }

        const overlapping = await query.getMany()
        if (overlapping.length > 0) {
            throw new HttpException({
                status: HttpStatus.CONFLICT,
                error: 'An active budget cap already exists in this period'
            }, HttpStatus.CONFLICT)
        }
    }

    async createBudgetCap(dto: CreateBudgetCapDto) {
        if (new Date(dto.to_date) < new Date(dto.from_date)) {
            throw new HttpException({ status: HttpStatus.BAD_REQUEST, error: 'To date must be after from date' }, HttpStatus.BAD_REQUEST)
        }
        await this.assertNoOverlap(dto.from_date, dto.to_date)

        const newCap = this.budgetCapRepo.create({
            label: dto.label,
            cap_amount: String(dto.cap_amount),
            from_date: new Date(dto.from_date),
            to_date: new Date(dto.to_date),
            remarks: dto.remarks,
            created_by: dto.created_by
        })
        await this.budgetCapRepo.save(newCap)
        return { message: "Budget cap created successfully" }
    }

    async updateBudgetCap(dto: UpdateBudgetCapDto) {
        if (new Date(dto.to_date) < new Date(dto.from_date)) {
            throw new HttpException({ status: HttpStatus.BAD_REQUEST, error: 'To date must be after from date' }, HttpStatus.BAD_REQUEST)
        }
        await this.assertNoOverlap(dto.from_date, dto.to_date, dto.id)

        await this.budgetCapRepo.createQueryBuilder()
            .update(FinanceBudgetCapEntity)
            .set({
                label: dto.label,
                cap_amount: String(dto.cap_amount),
                from_date: new Date(dto.from_date),
                to_date: new Date(dto.to_date),
                remarks: dto.remarks
            })
            .where('id::VARCHAR = :id', { id: dto.id })
            .execute()

        return { message: "Budget cap updated successfully" }
    }

    async getBudgetCapList(pagination: Pagination) {
        let query = this.budgetCapRepo.createQueryBuilder('cap')
            .where({ is_active: true })
            .orderBy('cap.from_date', 'DESC')

        if (pagination?.search) {
            query = query.andWhere('LOWER(cap.label) LIKE :label', { label: `%${pagination.search.toLowerCase()}%` })
        }

        if (pagination?.page) {
            query = query.limit(pagination.limit).offset((pagination.page - 1) * pagination.limit)
        }

        const [list, count] = await query.getManyAndCount()
        return { list, count }
    }

    async getActiveBudgetCap() {
        return await this.budgetCapRepo.findOne({ where: { is_active: true }, order: { from_date: 'DESC' } })
    }

    async deleteBudgetCap(dto: DeleteByIdDto) {
        const cap = await this.budgetCapRepo.findOne({ where: { id: dto.id as UUID } })
        if (!cap) {
            return { message: "Budget cap not found" }
        }
        await this.budgetCapRepo.update(dto.id as UUID, { is_active: false } as Partial<FinanceBudgetCapEntity>)
        return { message: "Budget cap deleted successfully" }
    }

    // ---------------- Manual entry screens ----------------

    async createPayment(dto: CreatePaymentDto) {
        const category = await this.categoryRepo.findOne({ where: { id: dto.category_id as UUID } })
        if (!category) {
            throw new HttpException({ status: HttpStatus.NOT_FOUND, error: 'Category not found' }, HttpStatus.NOT_FOUND)
        }

        let payee_name: string | undefined
        if (dto.payee_type === 'vendor' && dto.payee_id) {
            const vendor = await this.vendorRepo.findOne({ where: { id: dto.payee_id as UUID } })
            payee_name = vendor?.vendor_name
        } else if (dto.payee_type === 'supplier' && dto.payee_id) {
            const supplier = await this.supplierRepo.findOne({ where: { id: dto.payee_id as UUID } })
            payee_name = supplier?.supplier_name
        }

        let customer_name: string | undefined
        if (dto.customer_id) {
            const customer = await this.customerRepo.findOne({ where: { id: dto.customer_id as UUID } })
            customer_name = customer?.customer_name
        }

        const order_no = dto.order_id ? await this.resolveOrderNo(dto.order_id) : null

        const transaction = this.transactionRepo.create({
            transaction_type: 'Pay',
            source: 'manual',
            category_id: dto.category_id,
            category_name: category.category_name,
            amount: String(dto.amount),
            mode: dto.mode,
            payee_type: dto.payee_type,
            payee_id: dto.payee_id,
            payee_name,
            customer_id: dto.customer_id,
            customer_name,
            order_id: dto.order_id,
            order_no,
            remarks: dto.remarks,
            paid_by: dto.paid_by
        })
        const saved = await this.transactionRepo.save(transaction)
        return { message: "Payment recorded successfully", id: saved.id }
    }

    async createReceipt(dto: CreateReceiptDto) {
        const category = await this.categoryRepo.findOne({ where: { id: dto.category_id as UUID } })
        if (!category) {
            throw new HttpException({ status: HttpStatus.NOT_FOUND, error: 'Category not found' }, HttpStatus.NOT_FOUND)
        }

        let customer_name: string | undefined
        if (dto.customer_id) {
            const customer = await this.customerRepo.findOne({ where: { id: dto.customer_id as UUID } })
            customer_name = customer?.customer_name
        }

        const order_no = dto.order_id ? await this.resolveOrderNo(dto.order_id) : null

        const transaction = this.transactionRepo.create({
            transaction_type: 'Receive',
            source: 'manual',
            category_id: dto.category_id,
            category_name: category.category_name,
            amount: String(dto.amount),
            mode: dto.mode,
            customer_id: dto.customer_id,
            customer_name,
            order_id: dto.order_id,
            order_no,
            remarks: dto.remarks,
            paid_by: dto.paid_by
        })
        const saved = await this.transactionRepo.save(transaction)
        return { message: "Receipt recorded successfully", id: saved.id }
    }

    async getTransactionList(filter: FinanceTransactionFilterDto) {
        let query = this.transactionRepo.createQueryBuilder('t')
            .where({ is_active: true })
            .orderBy('t.created_at', 'DESC')

        if (filter?.transaction_type) {
            query = query.andWhere('t.transaction_type = :transactionType', { transactionType: filter.transaction_type })
        }

        if (filter?.category_id) {
            query = query.andWhere('t.category_id = :categoryId', { categoryId: filter.category_id })
        }

        if (filter?.from_date && filter?.to_date) {
            query = query.andWhere('t.created_at BETWEEN :from AND :to', { from: filter.from_date, to: filter.to_date })
        }

        if (filter?.search) {
            const search = `%${filter.search.toLowerCase()}%`
            query = query.andWhere(
                '(LOWER(t.category_name) LIKE :search OR LOWER(t.payee_name) LIKE :search OR LOWER(t.customer_name) LIKE :search OR LOWER(t.remarks) LIKE :search OR LOWER(t.order_no) LIKE :search)',
                { search }
            )
        }

        if (filter?.page) {
            query = query.limit(filter.limit).offset((filter.page - 1) * filter.limit)
        }

        const [list, count] = await query.getManyAndCount()
        return { list, count }
    }

    async getCapSummary() {
        const activeCap = await this.getActiveBudgetCap()
        if (!activeCap) {
            return { activeCap: null, totalPaid: "0", remaining: "0", percentUsed: 0, isExceeded: false }
        }

        const result = await this.transactionRepo.createQueryBuilder('t')
            .select('COALESCE(SUM(t.amount::numeric), 0)', 'total')
            .where('t.is_active = true')
            .andWhere("t.transaction_type = 'Pay'")
            .andWhere('t.created_at BETWEEN :from AND :to', { from: activeCap.from_date, to: activeCap.to_date })
            .getRawOne()

        const totalPaid = Number(result?.total) || 0
        const capAmount = Number(activeCap.cap_amount) || 0
        const remaining = capAmount - totalPaid
        const percentUsed = capAmount > 0 ? Number(((totalPaid / capAmount) * 100).toFixed(2)) : 0

        return {
            activeCap,
            totalPaid: String(totalPaid),
            remaining: String(remaining),
            percentUsed,
            isExceeded: totalPaid > capAmount
        }
    }

    // ---------------- Shared auto-hook (called from AdminService/OrderService) ----------------

    async recordAutoTransaction(params: RecordAutoTransactionParams) {
        const category = await this.findOrCreateSystemCategory(params.default_category_name)
        const order_no = params.order_id ? await this.resolveOrderNo(params.order_id) : null

        const transaction = this.transactionRepo.create({
            transaction_type: params.transaction_type,
            source: 'auto',
            category_id: category.id,
            category_name: category.category_name,
            amount: String(params.amount),
            mode: params.mode,
            payee_type: params.payee_type,
            payee_id: params.payee_id,
            payee_name: params.payee_name,
            order_id: params.order_id,
            order_no,
            machine_id: params.machine_id,
            remarks: params.remarks,
            paid_by: params.paid_by,
            vendor_payment_id: params.vendor_payment_id,
            supplier_payment_id: params.supplier_payment_id
        })
        await this.transactionRepo.save(transaction)
    }

    private async findOrCreateSystemCategory(name: string): Promise<FinanceCategoryEntity> {
        const existing = await this.categoryRepo.findOne({ where: { is_active: true, category_name: name } })
        if (existing) {
            return existing
        }
        const created = this.categoryRepo.create({ category_name: name, type: 'Payment', is_system: true })
        return await this.categoryRepo.save(created)
    }

    private async resolveOrderNo(order_id: string): Promise<string | null> {
        const order = await this.orderConfirmationRepo.createQueryBuilder('o')
            .leftJoinAndSelect('o.quotation', 'q')
            .leftJoinAndSelect('o.spares_quotation', 'sq')
            .where('o.id = :id', { id: order_id })
            .getOne()

        return order?.quotation?.quotation_no ?? order?.spares_quotation?.quotation_no ?? null
    }
}

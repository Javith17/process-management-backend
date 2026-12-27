import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { UUID } from 'crypto';
import { DeleteByIdDto } from 'src/dto/admin.dto';
import { Pagination } from 'src/dto/pagination.dto';
import {
    CreateFinanceCategoryDto, CreatePaymentDto,
    FinanceTransactionFilterDto, RecordAutoTransactionParams, UpdateFinanceCategoryDto
} from 'src/dto/finance.dto';
import { FinanceCategoryEntity } from 'src/model/finance_category.entity';
import { FinanceBudgetCapEntity } from 'src/model/finance_budget_cap.entity';
import { FinanceTransactionEntity } from 'src/model/finance_transaction.entity';
import { VendorEntity } from 'src/model/vendor.entity';
import { SupplierEntity } from 'src/model/supplier.entity';
import { CustomerEntity } from 'src/model/customer.entity';
import { OrderConfirmationEntity } from 'src/model/order_confirmation.entity';
import { ProductionMachinePartEntity } from 'src/model/production_machine_part.entity';
import { ProductionMachineBoughtoutEntity } from 'src/model/production_machine_boughtout.entity';
import { VendorPaymentEntity } from 'src/model/vendor_payment.entity';
import { SupplierPaymentEntity } from 'src/model/supplier_payment.entity';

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
        @InjectRepository(ProductionMachinePartEntity) private productionMachinePartRepo: Repository<ProductionMachinePartEntity>,
        @InjectRepository(ProductionMachineBoughtoutEntity) private productionMachineBoughtoutRepo: Repository<ProductionMachineBoughtoutEntity>,
        @InjectRepository(VendorPaymentEntity) private vendorPaymentRepo: Repository<VendorPaymentEntity>,
        @InjectRepository(SupplierPaymentEntity) private supplierPaymentRepo: Repository<SupplierPaymentEntity>,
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
            type: dto.type || 'Both',
            with_tax: dto.with_tax ?? true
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
            .set({ category_name: dto.category_name, type: dto.type || 'Both', with_tax: dto.with_tax ?? true })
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

    // ---------------- Budget cap (single, ever-growing total) ----------------
    // No manual CRUD, no date-ranged periods - cap_amount only ever grows via
    // addToBudgetCap(), called from quotation.service.ts whenever a quotation
    // is confirmed into an order (approved_cost added to the running total).

    async getActiveBudgetCap(manager?: EntityManager): Promise<FinanceBudgetCapEntity> {
        const budgetCapRepo = manager ? manager.getRepository(FinanceBudgetCapEntity) : this.budgetCapRepo
        const existing = await budgetCapRepo.findOne({ where: { is_active: true } })
        if (existing) {
            return existing
        }
        const created = budgetCapRepo.create({ cap_amount: '0' })
        return await budgetCapRepo.save(created)
    }

    async addToBudgetCap(amount: number, manager?: EntityManager): Promise<void> {
        if (!(amount > 0)) {
            return
        }
        const budgetCapRepo = manager ? manager.getRepository(FinanceBudgetCapEntity) : this.budgetCapRepo
        const cap = await this.getActiveBudgetCap(manager)
        const newAmount = (Number(cap.cap_amount) || 0) + amount
        await budgetCapRepo.update(cap.id, { cap_amount: String(newAmount) } as Partial<FinanceBudgetCapEntity>)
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
            with_tax: dto.with_tax,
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
        const capAmount = Number(activeCap.cap_amount) || 0

        const byTax = await this.transactionRepo.createQueryBuilder('t')
            .select('t.with_tax', 'with_tax')
            .addSelect('COALESCE(SUM(t.amount::numeric), 0)', 'total')
            .where('t.is_active = true')
            .andWhere("t.transaction_type = 'Pay'")
            .groupBy('t.with_tax')
            .getRawMany()

        const withTaxPaid = Number(byTax.find(r => r.with_tax === true)?.total) || 0
        const withoutTaxPaid = Number(byTax.find(r => r.with_tax === false)?.total) || 0
        const totalPaid = withTaxPaid + withoutTaxPaid

        // Per spec: pending limit only deducts the "with tax" paid portion
        // from the cap, not the total paid.
        const pendingLimit = Math.max(0, capAmount - withTaxPaid)
        const percentUsed = capAmount > 0 ? Number(((withTaxPaid / capAmount) * 100).toFixed(2)) : 0

        const byCategory = await this.transactionRepo.createQueryBuilder('t')
            .select('t.category_name', 'category_name')
            .addSelect('COALESCE(SUM(t.amount::numeric), 0)', 'total')
            .where('t.is_active = true')
            .andWhere("t.transaction_type = 'Pay'")
            .groupBy('t.category_name')
            .orderBy('total', 'DESC')
            .getRawMany()

        return {
            capAmount: String(capAmount),
            totalPaid: String(totalPaid),
            withTaxPaid: String(withTaxPaid),
            withoutTaxPaid: String(withoutTaxPaid),
            pendingLimit: String(pendingLimit),
            percentUsed,
            isExceeded: withTaxPaid > capAmount,
            byCategory: byCategory.map(row => ({
                category_name: row.category_name || 'Uncategorized',
                total: String(Number(row.total) || 0)
            }))
        }
    }

    // ---------------- Shared auto-hook (called from AdminService/OrderService) ----------------
    // All three accept an optional EntityManager so a caller running its own
    // payment-recording transaction can include the finance log / balance
    // recalculation in that same transaction instead of as a separate,
    // non-atomic write (a partial failure used to leave a payment recorded
    // with no trace in finance_transaction - see recordBoughtoutPayment /
    // recordVendorProcessPayment / makeVendorPayment).

    async recordAutoTransaction(params: RecordAutoTransactionParams, manager?: EntityManager) {
        const transactionRepo = manager ? manager.getRepository(FinanceTransactionEntity) : this.transactionRepo
        const category = await this.findOrCreateSystemCategory(params.default_category_name, manager)
        const order_no = params.order_id ? await this.resolveOrderNo(params.order_id, manager) : null

        const transaction = transactionRepo.create({
            transaction_type: params.transaction_type,
            source: 'auto',
            category_id: category.id,
            category_name: category.category_name,
            amount: String(params.amount),
            with_tax: params.with_tax ?? true,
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
        await transactionRepo.save(transaction)
    }

    private async findOrCreateSystemCategory(name: string, manager?: EntityManager): Promise<FinanceCategoryEntity> {
        const categoryRepo = manager ? manager.getRepository(FinanceCategoryEntity) : this.categoryRepo
        // Match on type too - a manually-created category sharing this name
        // but a different type (e.g. 'Receipt') must not be silently reused
        // for an auto-logged payment.
        const existing = await categoryRepo.findOne({
            where: [
                { is_active: true, category_name: name, type: 'Payment' },
                { is_active: true, category_name: name, type: 'Both' },
            ]
        })
        if (existing) {
            return existing
        }
        const created = categoryRepo.create({ category_name: name, type: 'Payment', is_system: true })
        return await categoryRepo.save(created)
    }

    private async resolveOrderNo(order_id: string, manager?: EntityManager): Promise<string | null> {
        const orderConfirmationRepo = manager ? manager.getRepository(OrderConfirmationEntity) : this.orderConfirmationRepo
        const order = await orderConfirmationRepo.createQueryBuilder('o')
            .leftJoinAndSelect('o.quotation', 'q')
            .leftJoinAndSelect('o.spares_quotation', 'sq')
            .where('o.id = :id', { id: order_id })
            .getOne()

        return order?.quotation?.quotation_no ?? order?.spares_quotation?.quotation_no ?? null
    }

    // ---------------- Vendor/supplier pending-payment reconciliation ----------------
    // Derived fresh from the payment ledger every time, rather than mutated
    // incrementally - this is what makes it self-healing instead of drifting
    // (and fixes the double-counting that incremental +=/-= math caused).

    async recalcVendorPendingPayment(vendorId: string, manager?: EntityManager): Promise<void> {
        const partRepo = manager ? manager.getRepository(ProductionMachinePartEntity) : this.productionMachinePartRepo
        const paymentRepo = manager ? manager.getRepository(VendorPaymentEntity) : this.vendorPaymentRepo
        const vendorRepo = manager ? manager.getRepository(VendorEntity) : this.vendorRepo

        const parts = await partRepo.find({ where: { vendor_id: vendorId, is_active: true } })
        const totalCost = parts.reduce((sum, p) => sum + (Number(p.cost) || 0), 0)

        const payments = await paymentRepo.find({ where: { vendor_id: vendorId, is_active: true } })
        const totalPaid = payments.reduce((sum, p) => sum + (Number(p.paid_amount) || 0), 0)

        const pending = Math.max(0, totalCost - totalPaid)
        await vendorRepo.update(vendorId as any, { pending_payment: String(pending) } as any)
    }

    async recalcSupplierPendingPayment(supplierId: string, manager?: EntityManager): Promise<void> {
        const boughtoutRepo = manager ? manager.getRepository(ProductionMachineBoughtoutEntity) : this.productionMachineBoughtoutRepo
        const paymentRepo = manager ? manager.getRepository(SupplierPaymentEntity) : this.supplierPaymentRepo
        const supplierRepo = manager ? manager.getRepository(SupplierEntity) : this.supplierRepo

        const boughtouts = await boughtoutRepo.find({ where: { supplier_id: supplierId, is_active: true } })
        const totalCost = boughtouts.reduce((sum, b) => sum + (Number(b.cost) || 0), 0)

        const payments = await paymentRepo.find({ where: { supplier_id: supplierId, is_active: true } })
        const totalPaid = payments.reduce((sum, p) => sum + (Number(p.paid_amount) || 0), 0)

        const pending = Math.max(0, totalCost - totalPaid)
        await supplierRepo.update(supplierId as any, { pending_payment: String(pending) } as any)
    }
}

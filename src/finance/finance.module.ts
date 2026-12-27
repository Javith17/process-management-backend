import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FinanceCategoryEntity } from "src/model/finance_category.entity";
import { FinanceBudgetCapEntity } from "src/model/finance_budget_cap.entity";
import { FinanceTransactionEntity } from "src/model/finance_transaction.entity";
import { VendorEntity } from "src/model/vendor.entity";
import { SupplierEntity } from "src/model/supplier.entity";
import { CustomerEntity } from "src/model/customer.entity";
import { OrderConfirmationEntity } from "src/model/order_confirmation.entity";
import { ProductionMachinePartEntity } from "src/model/production_machine_part.entity";
import { ProductionMachineBoughtoutEntity } from "src/model/production_machine_boughtout.entity";
import { VendorPaymentEntity } from "src/model/vendor_payment.entity";
import { SupplierPaymentEntity } from "src/model/supplier_payment.entity";
import { FinanceController } from "./finance.controller";
import { FinanceService } from "./finance.service";

@Module({
    imports: [TypeOrmModule.forFeature([
        FinanceCategoryEntity, FinanceBudgetCapEntity, FinanceTransactionEntity,
        VendorEntity, SupplierEntity, CustomerEntity, OrderConfirmationEntity,
        ProductionMachinePartEntity, ProductionMachineBoughtoutEntity,
        VendorPaymentEntity, SupplierPaymentEntity
    ])],
    controllers: [FinanceController],
    providers: [FinanceService],
    exports: [FinanceService]
})
export class FinanceModule {}

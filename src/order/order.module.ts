import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { BoughtOutEntity } from "src/model/bought_out.entity";
import { BoughtOutSuppliertEntity } from "src/model/bought_out_supplier.entity";
import { CustomerEntity } from "src/model/customer.entity";
import { MachineEntity } from "src/model/machine.entity";
import { MachineQuotationEntity } from "src/model/machine_quotation.entity";
import { OrderConfirmationEntity } from "src/model/order_confirmation.entity";
import { PartEntity } from "src/model/part.entity";
import { PartProcessEntity } from "src/model/part_process.entity";
import { PartProcessVendorEntity } from "src/model/part_process_vendor.entity";
import { ProcessEntity } from "src/model/process.entity";
import { ProductionMachineBoughtoutEntity } from "src/model/production_machine_boughtout.entity";
import { ProductionMachineHistoryEntity } from "src/model/production_machine_history.entity";
import { ProductionMachinePartEntity } from "src/model/production_machine_part.entity";
import { ProductionPartRescheduleEntity } from "src/model/production_part_reschedule.entity";
import { SectionAssemblyEntity } from "src/model/section_assembly.entity";
import { SubAssemblyEntity } from "src/model/sub_assembly.entity";
import { SupplierEntity } from "src/model/supplier.entity";
import { SupplierQuotationEntity } from "src/model/supplier_quotation.entity";
import { UserEntity } from "src/model/user.entity";
import { VendorEntity } from "src/model/vendor.entity";
import { VendorQuotationEntity } from "src/model/vendor_quotation.entity";
import { OrderController } from "./order.controller";
import { OrderService } from "./order.service";
import { AssemblyMachineSubEntity } from "src/model/assembly_machine_sub.entity";
import { AssemblyMachineMainEntity } from "src/model/assembly_machine_main.entity";
import { AssemblyMachineSectionEntity } from "src/model/assembly_machine_section.entity";
import { DeliveryChallanEntity } from "src/model/delivery_challan.entity";
import { VendorPaymentEntity } from "src/model/vendor_payment.entity";
import { VendorProcessInvoiceEntity } from "src/model/vendor_process_invoice.entity";
import { SupplierPaymentEntity } from "src/model/supplier_payment.entity";
import { PurchaseOrderEntity } from "src/model/purchase_order.entity";
import { InvoiceEntity } from "src/model/invoice.entity";
import { FinanceModule } from "src/finance/finance.module";

@Module({
    imports: [TypeOrmModule.forFeature([
      UserEntity, OrderConfirmationEntity, SubAssemblyEntity, ProductionMachinePartEntity,
      PartProcessEntity, PartEntity, BoughtOutEntity,
      BoughtOutSuppliertEntity, ProductionPartRescheduleEntity,
      ProductionMachineBoughtoutEntity, ProductionMachineHistoryEntity,
      VendorEntity, MachineEntity, CustomerEntity, OrderConfirmationEntity,
      AssemblyMachineSubEntity, AssemblyMachineMainEntity, AssemblyMachineSectionEntity,
      DeliveryChallanEntity, VendorPaymentEntity, VendorProcessInvoiceEntity,
      SupplierEntity, SupplierPaymentEntity, PurchaseOrderEntity, InvoiceEntity]), FinanceModule],
    controllers: [OrderController],
    providers: [OrderService]
  })
  export class OrderModule {}
  
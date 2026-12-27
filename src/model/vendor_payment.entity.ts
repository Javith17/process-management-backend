import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

@Entity('vendor_payments')
export abstract class VendorPaymentEntity extends BaseEntity{
    @Column({ nullable: true })
    vendor_id:string;

    @Column({ nullable: true })
    order_id:string;

    @Column({ nullable: true })
    machine_id:string;

    @Column({ nullable: true })
    part_id:string;

    // FK to production_machine_part.id - part_id above refers to the master
    // part catalog entry, which can be shared across many orders/processes,
    // so it can't be used alone to find prior payments for one specific
    // production run. This column is the precise per-line identifier
    // (mirrors supplier_payment.production_boughtout_id).
    @Column({ nullable: true })
    production_part_id:string;

    @Column({ nullable: true })
    process:string;

    @Column({ nullable: true })
    paid_amount:string;

    @Column({ nullable: true })
    mode:string;

    @Column({ nullable: true })
    remarks:string;

    @Column({ nullable: true })
    paid_by:string;

    @Column({ nullable: true, default: true })
    with_tax: boolean;
}

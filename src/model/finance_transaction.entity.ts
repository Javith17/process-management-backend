import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

@Entity('finance_transaction')
export abstract class FinanceTransactionEntity extends BaseEntity {
    @Column()
    transaction_type: string; // 'Pay' | 'Receive'

    @Column({ default: 'manual' })
    source: string; // 'manual' | 'auto'

    @Column({ nullable: true })
    category_id: string;

    @Column({ nullable: true })
    category_name: string;

    @Column()
    amount: string;

    @Column({ nullable: true })
    mode: string;

    @Column({ nullable: true })
    payee_type: string; // 'vendor' | 'supplier'

    @Column({ nullable: true })
    payee_id: string;

    @Column({ nullable: true })
    payee_name: string;

    @Column({ nullable: true })
    customer_id: string;

    @Column({ nullable: true })
    customer_name: string;

    @Column({ nullable: true })
    order_id: string;

    @Column({ nullable: true })
    order_no: string;

    @Column({ nullable: true })
    machine_id: string;

    @Column({ nullable: true })
    remarks: string;

    @Column({ nullable: true })
    paid_by: string;

    @Column({ nullable: true })
    vendor_payment_id: string;

    @Column({ nullable: true })
    supplier_payment_id: string;

    // Classification tag only - no computed tax split. Drives the "With Tax
    // Paid" / "Without Tax Paid" cards on the finance dashboard.
    @Column({ default: true })
    with_tax: boolean;
}

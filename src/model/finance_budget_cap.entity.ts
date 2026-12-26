import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

@Entity('finance_budget_cap')
export abstract class FinanceBudgetCapEntity extends BaseEntity {
    @Column()
    label: string;

    @Column()
    cap_amount: string;

    @Column({ type: 'date' })
    from_date: Date;

    @Column({ type: 'date' })
    to_date: Date;

    @Column({ nullable: true })
    remarks: string;

    @Column({ nullable: true })
    created_by: string;
}

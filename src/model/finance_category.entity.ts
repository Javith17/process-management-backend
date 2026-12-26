import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

@Entity('finance_category')
export abstract class FinanceCategoryEntity extends BaseEntity {
    @Column()
    category_name: string;

    @Column({ default: 'Both' })
    type: string; // 'Payment' | 'Receipt' | 'Both'

    @Column({ default: false })
    is_system: boolean;
}

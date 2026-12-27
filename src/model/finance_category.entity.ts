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

    // Default tax classification for this category - pre-fills the radio on
    // payment entry forms, but the actual transaction/payment can override it.
    @Column({ default: true })
    with_tax: boolean;
}

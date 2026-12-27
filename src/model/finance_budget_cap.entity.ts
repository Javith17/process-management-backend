import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

// A single, ever-growing budget cap - no date-ranged periods. cap_amount is
// incremented by FinanceService.addToBudgetCap() whenever a quotation is
// confirmed into an order (see quotation.service.ts approveRejectQuotation),
// never entered manually.
@Entity('finance_budget_cap')
export abstract class FinanceBudgetCapEntity extends BaseEntity {
    @Column({ default: '0' })
    cap_amount: string;
}

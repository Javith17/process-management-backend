import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID } from "class-validator";
import { UUID } from "crypto";
import { Pagination } from "./pagination.dto";

export class CreateFinanceCategoryDto {
    @IsString()
    @IsNotEmpty()
    category_name: string;

    @IsString()
    @IsOptional()
    type?: string; // 'Payment' | 'Receipt' | 'Both'
}

export class UpdateFinanceCategoryDto extends CreateFinanceCategoryDto {
    @IsUUID()
    @IsNotEmpty()
    id: string;
}

export class CreateBudgetCapDto {
    @IsString()
    @IsNotEmpty()
    label: string;

    @IsNumber()
    @IsNotEmpty()
    cap_amount: number;

    @IsDateString()
    @IsNotEmpty()
    from_date: string;

    @IsDateString()
    @IsNotEmpty()
    to_date: string;

    @IsString()
    @IsOptional()
    remarks?: string;

    @IsString()
    @IsOptional()
    created_by?: string;
}

export class UpdateBudgetCapDto extends CreateBudgetCapDto {
    @IsUUID()
    @IsNotEmpty()
    id: string;
}

export class CreatePaymentDto {
    @IsUUID()
    @IsNotEmpty()
    category_id: string;

    @IsNumber()
    @IsNotEmpty()
    amount: number;

    @IsString()
    @IsOptional()
    payee_type?: string; // 'vendor' | 'supplier'

    @IsString()
    @IsOptional()
    payee_id?: string;

    @IsString()
    @IsOptional()
    order_id?: string;

    @IsString()
    @IsOptional()
    customer_id?: string;

    @IsString()
    @IsNotEmpty()
    mode: string;

    @IsString()
    @IsOptional()
    remarks?: string;

    @IsString()
    @IsOptional()
    paid_by?: string;
}

export class CreateReceiptDto {
    @IsUUID()
    @IsNotEmpty()
    category_id: string;

    @IsNumber()
    @IsNotEmpty()
    amount: number;

    @IsString()
    @IsOptional()
    order_id?: string;

    @IsString()
    @IsOptional()
    customer_id?: string;

    @IsString()
    @IsNotEmpty()
    mode: string;

    @IsString()
    @IsOptional()
    remarks?: string;

    @IsString()
    @IsOptional()
    paid_by?: string;
}

export class FinanceTransactionFilterDto extends Pagination {
    @IsString()
    @IsOptional()
    transaction_type?: string; // 'Pay' | 'Receive'

    @IsString()
    @IsOptional()
    category_id?: string;

    @IsDateString()
    @IsOptional()
    from_date?: string;

    @IsDateString()
    @IsOptional()
    to_date?: string;
}

export interface RecordAutoTransactionParams {
    transaction_type: string;
    amount: number;
    mode?: string;
    remarks?: string;
    payee_type?: string;
    payee_id?: string;
    payee_name?: string;
    order_id?: string;
    machine_id?: string;
    paid_by?: string;
    vendor_payment_id?: string;
    supplier_payment_id?: string;
    default_category_name: string;
}

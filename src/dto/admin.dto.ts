import { IsArray, IsBoolean, IsDateString, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, IsUUID } from "class-validator";
import { UUID } from "crypto";

export class DeleteByIdDto {
    @IsUUID()
    @IsNotEmpty()
    id: UUID;
}

export class CreateRole {
    @IsString()
    @IsOptional()
    id: UUID;

    @IsString()
    @IsNotEmpty()
    role_name: string;

    @IsString()
    role_code: string;

    @IsArray()
    screens: [];

    // Either one of the fixed layouts ('Super Admin'/'Admin'/'Followup'/'Store'/'Engineer'/'None')
    // or a reference to a custom dashboard, stored as `custom:<customDashboardId>` — validated in
    // AdminService.createRole/updateRole since the shape (a uuid suffix) isn't a static whitelist.
    @IsString()
    @IsOptional()
    dashboard: string;
}

export class CreateCustomDashboardWidget {
    @IsString()
    @IsNotEmpty()
    id: string;

    @IsString()
    @IsNotEmpty()
    widgetKey: string;

    @IsNumber()
    x: number;

    @IsNumber()
    y: number;

    @IsNumber()
    w: number;

    @IsNumber()
    h: number;
}

export class CreateCustomDashboard {
    @IsString()
    @IsOptional()
    id: UUID;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsArray()
    widgets: CreateCustomDashboardWidget[];
}


export class CreateUser {
    @IsString()
    @IsNotEmpty()
    empName: string;

    @IsString()
    @IsNotEmpty()
    empCode: string;

    @IsString()
    password: string;

    @IsUUID()
    roleId: UUID;

    @IsString()
    category: string;

    @IsObject()
    @IsOptional()
    details: any;

    @IsObject()
    @IsOptional()
    insurance_details: any;

    @IsString()
    @IsOptional()
    salary: string;
}

export class UpdateUserDto {
  @IsString()
  id: string;

  @IsString()
  @IsOptional()
  empName?: string;

  @IsString()
  @IsOptional()
  empCode?: string;

  @IsUUID()
  @IsOptional()
  roleId?: UUID;

  @IsString()
  @IsOptional()
  category?: string;

  @IsObject()
  @IsOptional()
  details?: any;

  @IsObject()
  @IsOptional()
  insurance_details?: any;

  @IsString()
  @IsOptional()
  salary?: string;
}

export class UpdateUserPassword {
    @IsString()
    @IsNotEmpty()
    userId: UUID;

    @IsNotEmpty()
    @IsString()
    password: string;
}

export class CreateProcess {
    @IsString()
    @IsNotEmpty()
    process_name: string;
}

export class UpdateProcess {
    @IsUUID()
    @IsNotEmpty()
    id: string;

    @IsString()
    @IsNotEmpty()
    process_name: string;
}

export class CreateEnquiry {
    @IsString()
    @IsNotEmpty()
    customer_name: string;

    @IsString()
    @IsOptional()
    existing_customer_id: string;

    @IsString()
    @IsNotEmpty()
    machine_name: string;

    @IsString()
    @IsOptional()
    existing_machine_id: string;

    @IsString()
    @IsNotEmpty()
    contact_no: string;

    @IsObject()
    @IsNotEmpty()
    address: any;

    @IsString()
    @IsOptional()
    gst_no: string;

    @IsString()
    @IsNotEmpty()
    enquiry_resource: string;

    @IsString()
    @IsNotEmpty()
    level1_user: UUID;

    @IsString()
    @IsOptional()
    technical_discussion_user: UUID;

    @IsString()
    @IsOptional()
    remarks: string;

    @IsOptional()
    quotation_date: Date;

    @IsOptional()
    reminder_date: Date;

    @IsOptional()
    cost: number;

    @IsOptional()
    qty: number;

    @IsOptional()
    quotation_terms: string[];
}

export class CreateVendor {
    @IsString()
    vendor_id: UUID;

    @IsString()
    @IsNotEmpty()
    vendor_name: string;

    @IsString()
    @IsNotEmpty()
    vendor_address1: string;

    @IsString()
    vendor_address2: string;

    @IsString()
    @IsOptional()
    vendor_gst: string;

    @IsString()
    @IsOptional()
    vendor_account_no: string;

    @IsString()
    @IsOptional()
    vendor_bank_name: string;

    @IsString()
    @IsOptional()
    vendor_ifsc: string;

    @IsString()
    @IsNotEmpty()
    vendor_city: string;

    @IsString()
    @IsNotEmpty()
    vendor_state: string;

    @IsString()
    @IsNotEmpty()
    vendor_pincode: string;

    @IsString()
    vendor_location: string;

    @IsString()
    @IsNotEmpty()
    vendor_mobile_no1: string;

    @IsString()
    @IsOptional()
    vendor_mobile_no2: string;

    @IsArray()
    vendor_process_list: CreateVendorProcess[]
}

export class CreateVendorProcess {
    @IsString()
    process_id: string;

    @IsString()
    process_name: string;
}

export class CreateSupplier {
    @IsString()
    @IsNotEmpty()
    supplier_id: string;

    @IsString()
    @IsNotEmpty()
    supplier_name: string;

    @IsString()
    supplier_address1: string;

    @IsString()
    @IsNotEmpty()
    supplier_address2: string;

    @IsString()
    @IsOptional()
    supplier_account_no: string;

    @IsString()
    @IsOptional()
    supplier_bank_name: string;

    @IsString()
    @IsNotEmpty()
    supplier_gst: string;

    @IsString()
    @IsOptional()
    supplier_ifsc: string;

    @IsString()
    supplier_location: string;

    @IsString()
    @IsNotEmpty()
    supplier_mobile_no1: string;

    @IsString()
    @IsOptional()
    supplier_mobile_no2: string;

    @IsString()
    @IsNotEmpty()
    supplier_city: string;

    @IsString()
    @IsNotEmpty()
    supplier_state: string;

    @IsString()
    @IsNotEmpty()
    supplier_pincode: string;
}

export class CreateCustomer {
    @IsString()
    customer_id?: UUID;

    @IsString()
    @IsNotEmpty()
    customer_name: string;

    @IsString()
    @IsNotEmpty()
    customer_address1: string;

    @IsString()
    @IsNotEmpty()
    customer_city: string;

    @IsString()
    @IsNotEmpty()
    customer_state: string;

    @IsString()
    @IsNotEmpty()
    customer_pincode: string;

    @IsString()
    customer_address2?: string;

    @IsString()
    @IsOptional()
    customer_account_no?: string;

    @IsString()
    @IsOptional()
    customer_bank_name?: string;

    @IsString()
    @IsOptional()
    customer_ifsc?: string;

    @IsString()
    customer_mobile_no1: string;

    @IsString()
    customer_mobile_no2?: string;

    @IsString()
    customer_gst: string;

    @IsBoolean()
    is_machine?: boolean;

    @IsBoolean()
    is_spares?: boolean;

    @IsBoolean()
    is_spm?: boolean;
}

export class UpdateEnquiryStatus {
    @IsString()
    @IsNotEmpty()
    enquiry_id: UUID;

    @IsString()
    @IsNotEmpty()
    status: string;

    @IsUUID()
    @IsOptional()
    level2_user: UUID;

    @IsString()
    @IsOptional()
    remarks: string;

    @IsDateString()
    @IsNotEmpty()
    quotation_date: Date;

    @IsDateString()
    @IsNotEmpty()
    reminder_date: Date;

    @IsNumber()
    qty: number;

    @IsNumber()
    cost: number;

    @IsString()
    @IsOptional()
    approved_by: string;

    @IsString()
    @IsOptional()
    quotation_terms: string[];
}

export class UpdateNotificationToken {
    @IsString()
    @IsNotEmpty()
    user_id: UUID;

    @IsString()
    @IsOptional()
    notification_token: string;
}

export class VendorPaymentDto {
    @IsString()
    @IsNotEmpty()
    vendor_id: UUID;

    @IsNumber()
    @IsNotEmpty()
    paid_amount: number;

    @IsString()
    @IsOptional()
    mode: string;

    @IsString()
    @IsOptional()
    remarks: string;

    @IsString()
    paid_by: UUID;

    @IsBoolean()
    @IsOptional()
    with_tax?: boolean;
}

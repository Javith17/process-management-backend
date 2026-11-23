import { Body, Controller, Get, Param, Post, Put, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { UUID } from 'crypto';
import { AuthGuard } from 'src/auth/guard/auth.guard';
import { AuthInterceptor } from 'src/auth/middleware/interceptor.middleware';
import { CreateCustomDashboard, CreateCustomer, CreateEnquiry, CreateProcess, CreateRole, CreateSupplier, CreateUser, CreateVendor, DeleteByIdDto, UpdateEnquiryStatus, UpdateNotificationToken,UpdateProcess,UpdateUserDto, UpdateUserPassword, VendorPaymentDto } from 'src/dto/admin.dto';
import { Pagination } from 'src/dto/pagination.dto';
import { AdminService } from './admin.service';

@UseGuards(AuthGuard)
@UseInterceptors(AuthInterceptor)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}
  
    @Get("/check")
    checkController(){
        return 'Connected successfully'
    }

    @Post('/createRole')
    createRole(@Body() createRole: CreateRole){
        return this.adminService.createRole(createRole);
    }

    @Put('/updateRole')
    updateRole(@Body() updateRole: CreateRole){
        return this.adminService.updateRole(updateRole);
    }

    @Post('/deleteRole')
    deleteRole(@Body() deleteRoleDto: DeleteByIdDto){
        return this.adminService.deleteRole(deleteRoleDto);
    }

    @Get('/roles')
    getRoles(@Query() pagination: Pagination){
        return this.adminService.getAllRoles(pagination)
    }

    @Get('/roles/:id')
    getRoleById(@Param('id') id:UUID){
        return this.adminService.getRoleById(id)
    }
    
    @Post('/createUser')
    createUser(@Body() createUser: CreateUser){
        return this.adminService.createNewUser(createUser)
    }

    @Post('/updateUser')
    updateUser(@Body() updateUserDto: UpdateUserDto) {
        return this.adminService.updateUser(updateUserDto);
    }

    @Post('/deleteUser')
    deleteUser(@Body() deleteUserDto: DeleteByIdDto) {
        return this.adminService.deleteUser(deleteUserDto);
    }
  
    @Get('/users')
    getUsers(@Query() pagination: Pagination){
        return this.adminService.getAllUsers(pagination)
    }

    @Get('/users/:id')
    getUserById(@Param('id') id:UUID){
        return this.adminService.getUserById(id)
    }

    @Post('/changePassword')
    changePassword(@Body() updatePassword: UpdateUserPassword){
        return this.adminService.changePassword(updatePassword)
    }

    @Post('/createProcess')
    createProcess(@Body() createProcess: CreateProcess){
        return this.adminService.createProcess(createProcess)
    }

    @Post('/updateProcess')
    updateProcess(@Body() updateProcess: UpdateProcess){
        return this.adminService.updateProcess(updateProcess)
    }

    @Get('/processList')
    getProcessList(@Query() pagination: Pagination){
        return this.adminService.getAllProcess(pagination)
    }

    @Post('/deleteProcess')
    deleteProcess(@Body() deleteProcessDto: DeleteByIdDto){
        return this.adminService.deleteProcess(deleteProcessDto)
    }

    @Post('/createVendor')
    createVendor(@Body() createVendor: CreateVendor){
        return this.adminService.createNewVendor(createVendor)
    }

    @Post('/updateVendor')
    updateVendor(@Body() createVendor: CreateVendor){
        return this.adminService.updateVendor(createVendor)
    }

    @Post('/deleteVendor')
    deleteVendor(@Body() deleteVendorDto: DeleteByIdDto){
        return this.adminService.deleteVendor(deleteVendorDto)
    }

    @Get('/vendor/:id')
    getVendorById(@Param('id') id:UUID){
        return this.adminService.getVendorById(id)
    }

    @Get('/vendorsList')
    getVendors(@Query() pagination: Pagination){
        return this.adminService.getVendorsList(pagination)
    }

    @Post('/vendorPayment')
    makeVendorPayment(@Body() vendorPaymentDto: VendorPaymentDto){
        return this.adminService.makeVendorPayment(vendorPaymentDto)
    }

    @Post('/createSupplier')
    createSupplier(@Body() createSupplier: CreateSupplier){
        return this.adminService.createNewSupplier(createSupplier)
    }

    @Get('/suppliersList')
    getSuppliers(@Query() pagination: Pagination){
        return this.adminService.getSuppliers(pagination)
    }

    @Get('/supplier/:id')
    getSupplierById(@Param('id') id:UUID){
        return this.adminService.getSupplierById(id)
    }

    @Post('/updateSupplier')
    updateSupplier(@Body() createSupplier: CreateSupplier){
        return this.adminService.updateSupplier(createSupplier)
    }

    @Post('/deleteSupplier')
    deleteSupplier(@Body() deleteSupplierDto: DeleteByIdDto){
        return this.adminService.deleteSupplier(deleteSupplierDto)
    }

    @Post('/createCustomer')
    createCustomer(@Body() createCustomer: CreateCustomer){
        return this.adminService.createNewCustomer(createCustomer)
    }

    @Get('/customersList')
    getCustomers(@Query() pagination: Pagination){
        return this.adminService.getCustomers(pagination)
    }

    @Get('/customer/:id')
    getCustomerDetail(@Param('id') id:UUID){
        return this.adminService.getCustomerById(id)
    }

    @Post('/updateCustomer')
    updateCustomer(@Body() createCustomer: CreateCustomer){
        return this.adminService.updateCustomer(createCustomer)
    }

    @Get('/vendorsHistory')    
    getVendorsHistory(@Query() pagination: Pagination){
        return this.adminService.getVendorHistory(pagination)
    }

    @Get('/suppliersHistory')    
    getSuppliersHistory(@Query() pagination: Pagination){
        return this.adminService.getSupplierHistory(pagination)
    }

    @Get('/customersHistory')
    getCUstomersHistory(@Query() pagination: Pagination){
        return this.adminService.getCustomerHistory(pagination)
    }

    @Post('/createEnquiry')
    createEnquiry(@Body() createEnquiry: CreateEnquiry){
        return this.adminService.createEnquiry(createEnquiry);
    }

    @Get('/enquiries')
    getEnquiries(@Query() pagination: Pagination){
        return this.adminService.getEnquiries(pagination);
    }

    @Post('/updateEnquiryStatus')
    updateEnquiriesStatus(@Body() cmd: UpdateEnquiryStatus){
        return this.adminService.updateEnquiryStatus(cmd);
    }

    @Post('/updateNotificationToken')
    updateNotificationToken(@Body() cmd: UpdateNotificationToken){
        return this.adminService.updateNotificationToken(cmd);
    }

    @Post('/marketingDashboard')
    marketingDashboardData(@Body() cmd: UpdateNotificationToken){
        return this.adminService.getMarketingDashboardData(cmd);
    }

    @Post('/createCustomDashboard')
    createCustomDashboard(@Body() createCustomDashboard: CreateCustomDashboard){
        return this.adminService.createCustomDashboard(createCustomDashboard);
    }

    @Put('/updateCustomDashboard')
    updateCustomDashboard(@Body() updateCustomDashboard: CreateCustomDashboard){
        return this.adminService.updateCustomDashboard(updateCustomDashboard);
    }

    @Post('/deleteCustomDashboard')
    deleteCustomDashboard(@Body() deleteCustomDashboardDto: DeleteByIdDto){
        return this.adminService.deleteCustomDashboard(deleteCustomDashboardDto);
    }

    @Get('/customDashboards')
    getCustomDashboards(@Query() pagination: Pagination){
        return this.adminService.getAllCustomDashboards(pagination)
    }

    @Get('/customDashboards/:id')
    getCustomDashboardById(@Param('id') id:UUID){
        return this.adminService.getCustomDashboardById(id)
    }
}

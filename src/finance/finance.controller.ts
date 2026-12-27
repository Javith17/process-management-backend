import { Body, Controller, Get, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from 'src/auth/guard/auth.guard';
import { AuthInterceptor } from 'src/auth/middleware/interceptor.middleware';
import { DeleteByIdDto } from 'src/dto/admin.dto';
import { Pagination } from 'src/dto/pagination.dto';
import {
    CreateFinanceCategoryDto, CreatePaymentDto,
    FinanceTransactionFilterDto, UpdateFinanceCategoryDto
} from 'src/dto/finance.dto';
import { FinanceService } from './finance.service';

@UseGuards(AuthGuard)
@UseInterceptors(AuthInterceptor)
@Controller('finance')
export class FinanceController {
    constructor(private readonly financeService: FinanceService) { }

    @Post('/createCategory')
    createCategory(@Body() dto: CreateFinanceCategoryDto) {
        return this.financeService.createCategory(dto)
    }

    @Post('/updateCategory')
    updateCategory(@Body() dto: UpdateFinanceCategoryDto) {
        return this.financeService.updateCategory(dto)
    }

    @Get('/categoryList')
    getCategoryList(@Query() pagination: Pagination & { type?: string }) {
        return this.financeService.getCategoryList(pagination)
    }

    @Post('/deleteCategory')
    deleteCategory(@Body() dto: DeleteByIdDto) {
        return this.financeService.deleteCategory(dto)
    }

    @Post('/createPayment')
    createPayment(@Body() dto: CreatePaymentDto) {
        return this.financeService.createPayment(dto)
    }

    @Get('/transactionList')
    getTransactionList(@Query() filter: FinanceTransactionFilterDto) {
        return this.financeService.getTransactionList(filter)
    }

    @Get('/capSummary')
    getCapSummary() {
        return this.financeService.getCapSummary()
    }
}

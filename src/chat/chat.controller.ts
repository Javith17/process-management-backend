import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from 'src/auth/guard/auth.guard';
import { ChatAskDto } from './chat.dto';
import { ChatService } from './chat.service';
const jwt = require('jsonwebtoken')

@UseGuards(AuthGuard)
@Controller('chat')
export class ChatController {
    constructor(private readonly chatService: ChatService, private configService: ConfigService) { }

    @Post('/ask')
    @HttpCode(200)
    ask(@Body() dto: ChatAskDto, @Req() request: any) {
        // The user comes from the signed token, never from the request body
        const token = request.headers.authorization.replace('Bearer ', '')
        const { userId } = jwt.verify(token, this.configService.get('JWT_SECRET'))
        return this.chatService.ask(userId, dto?.messages)
    }
}

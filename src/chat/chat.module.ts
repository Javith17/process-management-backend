import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoleEntity } from 'src/model/role.entity';
import { UserEntity } from 'src/model/user.entity';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { McpClient } from './mcp.client';

@Module({
    imports: [TypeOrmModule.forFeature([UserEntity, RoleEntity])],
    controllers: [ChatController],
    providers: [ChatService, McpClient]
})
export class ChatModule { }

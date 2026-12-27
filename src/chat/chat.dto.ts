export class ChatMessageDto {
    role: 'user' | 'assistant';
    content: string;
}

export class ChatAskDto {
    // Conversation so far, oldest first. The last message is the new question.
    messages: ChatMessageDto[];
}

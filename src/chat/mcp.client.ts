import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type McpTool = { name: string, description?: string, inputSchema: any }

const TOOL_LIST_TTL_MS = 5 * 60 * 1000
const MAX_RESULT_CHARS = 24000

// Small client for the MCP Toolbox server (tools.yaml). Runs on the server only: the
// browser never talks to MCP directly.
@Injectable()
export class McpClient {
    private readonly logger = new Logger(McpClient.name)
    private tools: McpTool[] = []
    private toolsLoadedAt = 0

    constructor(private configService: ConfigService) { }

    async listTools(): Promise<McpTool[]> {
        if (this.tools.length === 0 || Date.now() - this.toolsLoadedAt > TOOL_LIST_TTL_MS) {
            const result = await this.rpc('tools/list', {})
            // fixed order keeps the LLM prompt identical between requests, so it can be cached
            this.tools = result.tools.sort((a: McpTool, b: McpTool) => a.name.localeCompare(b.name))
            this.toolsLoadedAt = Date.now()
        }
        return this.tools
    }

    async callTool(name: string, args: any): Promise<{ text: string, isError: boolean }> {
        const result = await this.rpc('tools/call', { name, arguments: args || {} })
        let text = (result.content || []).map((c: any) => c.text).filter(Boolean).join('\n')
        if (text.length > MAX_RESULT_CHARS) {
            text = text.slice(0, MAX_RESULT_CHARS) + '\n[Result cut off. Use filters or a smaller limit.]'
        }
        return { text: text || 'No rows found.', isError: !!result.isError }
    }

    private async rpc(method: string, params: any) {
        const url = this.configService.get('MCP_URL') || 'http://127.0.0.1:5000/mcp'
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json, text/event-stream',
                'MCP-Protocol-Version': '2025-06-18'
            },
            body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
            signal: AbortSignal.timeout(15000)
        } as any)
        if (!response.ok) {
            throw new Error(`MCP server returned ${response.status}`)
        }
        const body: any = await response.json()
        if (body.error) {
            this.logger.warn(`MCP ${method} failed: ${body.error.message}`)
            throw new Error(body.error.message)
        }
        return body.result
    }
}

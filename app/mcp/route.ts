import { mcpHandler } from "@/lib/mcp";

// Every request here is a quick lookup over static data, so a stream still open after this long
// is only holding a function open. Stops it well before the platform's much longer default.
export const maxDuration = 30;

export function GET(request: Request) {
  return mcpHandler.fetch(request);
}

export function POST(request: Request) {
  return mcpHandler.fetch(request);
}

export function DELETE(request: Request) {
  return mcpHandler.fetch(request);
}

import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { trace, SpanStatusCode } from "@opentelemetry/api";

let sdk: NodeTracerProvider | undefined;
export function initializeTracing() {
  if (!process.env.LANGFUSE_PUBLIC_KEY || !process.env.LANGFUSE_SECRET_KEY) return;
  sdk = new NodeTracerProvider({
    spanProcessors: [new LangfuseSpanProcessor({
      mask: () => "[redacted]",
      shouldExportSpan: ({ otelSpan }) => otelSpan.name === "banking-assistant",
    })],
  });
  sdk.register();
}

export async function traceAssistant<T>(fn: () => Promise<T>) {
  return trace.getTracer("novabank").startActiveSpan("banking-assistant", async span => {
    try {
      const result = await fn();
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      span.setStatus({ code: SpanStatusCode.ERROR });
      throw error;
    } finally { span.end(); }
  });
}

import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const diagramImport = vi.hoisted(() => vi.fn());
const renderResponse = vi.hoisted(() => vi.fn());
vi.mock("@streamdown/mermaid", () => {
  diagramImport();
  throw new TypeError("Cannot read properties of undefined (reading 'for')");
});
vi.mock("@streamdown/cjk", () => ({ cjk: {} }));
vi.mock("@streamdown/code", () => ({ code: {} }));
vi.mock("@streamdown/math", () => ({ math: {} }));
vi.mock("streamdown", () => ({ Streamdown: (props: { children: string; plugins: object }) => {
  renderResponse(props);
  return <div>{props.children}</div>;
} }));
import { MessageResponse } from "@/components/ai-elements/message";

describe("Message rendering dependency failures", () => {
  it("does not load graphlib for normal responses", () => {
    render(<MessageResponse>Hola causa</MessageResponse>);
    expect(diagramImport).not.toHaveBeenCalled();
  });
  it("keeps the response available when the diagram import fails", async () => {
    const text = "```mermaid\ngraph TD\n A-->B\n```";
    render(<MessageResponse>{text}</MessageResponse>);
    await waitFor(() => expect(diagramImport).toHaveBeenCalledOnce());
    expect(renderResponse.mock.lastCall?.[0].plugins).not.toHaveProperty("mermaid");
  });
});
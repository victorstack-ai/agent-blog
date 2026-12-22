import React, { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import ErrorBoundary from '@docusaurus/ErrorBoundary';
import { ErrorBoundaryErrorMessageFallback } from '@docusaurus/theme-common';
import { MermaidContainerClassName, useMermaidRenderResult } from '@docusaurus/theme-mermaid/client';
import type { Props } from '@theme/Mermaid';

type RenderResult = NonNullable<ReturnType<typeof useMermaidRenderResult>>;

/** The width Mermaid drew the diagram at, from the third number of the root viewBox. */
function naturalWidth(svg: string): number | undefined {
  const width = Number(/<svg[^>]*\bviewBox="\s*\S+\s+\S+\s+([\d.]+)/.exec(svg)?.[1]);
  return width > 0 ? width : undefined;
}

function MermaidDiagram({ result }: { result: RenderResult }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) result.bindFunctions?.(ref.current);
  }, [result]);
  const width = naturalWidth(result.svg);
  return (
    <div
      ref={ref}
      className={MermaidContainerClassName}
      style={width ? ({ '--vs-diagram-width': `${width}px` } as CSSProperties) : undefined}
      dangerouslySetInnerHTML={{ __html: result.svg }}
    />
  );
}

function MermaidRenderer({ value }: Props): ReactNode {
  const result = useMermaidRenderResult({ text: value });
  return result && <MermaidDiagram result={result} />;
}

/**
 * Swizzled: exposes the natural width of each diagram, so src/css/custom.css can shrink it to the column
 * and stop while the labels are still readable.
 */
export default function Mermaid(props: Props): ReactNode {
  return (
    <ErrorBoundary fallback={(params) => <ErrorBoundaryErrorMessageFallback {...params} />}>
      <MermaidRenderer {...props} />
    </ErrorBoundary>
  );
}

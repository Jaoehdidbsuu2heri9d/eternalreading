import type { QueryClient } from "@tanstack/react-query";

// Only cache keys are batched. The server confirms chapters and awards first.
// These keys are string prefixes, so matching stays scoped to the same user and book.
export function readingRefresh(client: QueryClient) {
  const groups = new Map<string, string[][]>();
  return {
    invalidateQueries({ queryKey }: { queryKey: [string, ...string[]] }) {
      const list = groups.get(queryKey[0]) ?? [];
      list.push(queryKey);
      groups.set(queryKey[0], list);
    },
    flush() {
      return client.invalidateQueries({
        predicate: ({ queryKey }) => {
          const head = queryKey[0];
          return (
            typeof head === "string" &&
            !!groups.get(head)?.some((prefix) => prefix.every((value, i) => queryKey[i] === value))
          );
        },
      });
    },
  };
}

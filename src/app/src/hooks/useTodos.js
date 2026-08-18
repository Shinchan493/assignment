import { useCallback, useEffect, useState } from "react";
import { API_BASE } from "../config";

// Trailing slash avoids Django's APPEND_SLASH redirect on POST.
const TODOS_URL = `${API_BASE}/todos/`;

/**
 * Owns all todo state and server interaction, so components only render.
 * Returns the list, status flags, and the actions the UI needs.
 */
export default function useTodos() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(TODOS_URL);
      if (!res.ok) throw new Error(`Could not load todos (HTTP ${res.status}).`);
      const data = await res.json();
      setTodos(data.todos || []);
    } catch (err) {
      setError(err.message || "Could not load todos.");
    } finally {
      setLoading(false);
    }
  }, []);

  const addTodo = useCallback(
    async (description) => {
      const res = await fetch(TODOS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Could not create todo (HTTP ${res.status}).`);
      }
      // Re-fetch so the list matches the server.
      await fetchTodos();
    },
    [fetchTodos]
  );

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  return { todos, loading, error, addTodo, refresh: fetchTodos };
}

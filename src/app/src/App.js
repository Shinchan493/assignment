import { useState } from 'react';
import './App.css';
import useTodos from './hooks/useTodos';

export function App() {
  const { todos, loading, error, addTodo } = useTodos();

  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault(); // stop the browser's full-page form submission
    setSubmitting(true);
    setSubmitError(null);
    try {
      await addTodo(description.trim());
      setDescription(''); // clear only after the server confirmed the create
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderList = () => {
    if (loading) return <p className="muted">Loading todos…</p>;
    if (error) return <p className="error" role="alert">{error}</p>;
    if (todos.length === 0) {
      return <p className="muted">No todos yet — add the first one!</p>;
    }
    return (
      <ul className="todo-list">
        {todos.map((todo) => (
          <li className="todo-item" key={todo.id}>{todo.description}</li>
        ))}
      </ul>
    );
  };

  return (
    <div className="App">
      <h1>List of TODOs</h1>
      <div className="card">{renderList()}</div>

      <h1>Create a ToDo</h1>
      <div className="card">
        <form className="todo-form" onSubmit={handleSubmit}>
          <div className="todo-form-row">
            <input
              id="todo-description"
              className="todo-input"
              type="text"
              aria-label="Todo description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Enter todo description..."
              maxLength={300}
              required
              disabled={submitting}
            />
            <button className="todo-button" type="submit" disabled={submitting}>
              {submitting ? 'Adding…' : 'Add ToDo!'}
            </button>
          </div>
          {submitError && <p className="error" role="alert">{submitError}</p>}
        </form>
      </div>
    </div>
  );
}

export default App;

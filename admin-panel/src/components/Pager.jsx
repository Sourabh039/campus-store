// "Page 2 of 5 · 87 listings   [Previous] [Next]" under a table.
export default function Pager({ page, pages, total, noun, onPage }) {
  return (
    <div className="pager">
      <span>
        Page {page} of {pages} · {total} {noun}
      </span>
      <div className="actions">
        <button type="button" className="btn btn-small" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <button type="button" className="btn btn-small" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

// A spinning circle in the brand colours, shown while data loads.
export default function Loading() {
  return (
    <div className="loading" role="progressbar" aria-label="Loading">
      <div className="spinner" />
    </div>
  );
}

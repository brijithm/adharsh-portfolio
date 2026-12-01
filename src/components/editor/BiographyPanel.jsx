import { editor } from '../../data/editor.js';

// Intentionally tall (≈ two viewport heights) so the identity card sticks.
export default function BiographyPanel() {
  return (
    <div className="panel bio">
      <span className="section__label">Description</span>
      {editor.biography.map((b) => (
        <article key={b.heading} className="bio__block">
          <h3>{b.heading}</h3>
          <p>{b.body}</p>
        </article>
      ))}
    </div>
  );
}

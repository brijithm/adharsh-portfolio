import SectionHeading from '../components/SectionHeading.jsx';
import EditorIdentityCard from '../components/editor/EditorIdentityCard.jsx';
import BiographyPanel from '../components/editor/BiographyPanel.jsx';
import { editor } from '../data/editor.js';
import '../styles/editor.css';

export default function EditorSection() {
  return (
    <section id="the-editor" className="section ed">
      <div className="ed__layout">
        <div className="ed__head"><SectionHeading id="the-editor" /></div>
        <div className="ed__left"><EditorIdentityCard /></div>
        <div className="panel ed__name">
          <h3 className="ed__name-title">{editor.name}</h3>
          <p className="ed__name-line">{editor.statement}</p>
        </div>
        <div className="ed__bio"><BiographyPanel /></div>
      </div>
    </section>
  );
}

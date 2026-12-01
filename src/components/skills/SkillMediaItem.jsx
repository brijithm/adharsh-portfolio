import MediaSlot from '../MediaSlot.jsx';

export default function SkillMediaItem({ item, onSelect }) {
  return (
    <div className="skgal__item" data-aspect={item.aspect} data-skill={item.skillId}>
      <MediaSlot item={item} onClick={() => onSelect?.(item)} />
    </div>
  );
}

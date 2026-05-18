import { useState } from 'react';
import type { Menu } from '../types/menu';

interface Props {
  node: Menu;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onEdit: (node: Menu) => void;
  onDelete: (node: Menu) => void;
  onDragStart: (node: Menu) => void;
  onDrop: (targetNode: Menu) => void;
  draggedNode: Menu | null;
}

export function MenuTreeNode({
  node,
  selectedId,
  onSelect,
  onAddChild,
  onEdit,
  onDelete,
  onDragStart,
  onDrop,
  draggedNode,
}: Props) {
  const [expanded, setExpanded] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const hasChildren = node.children && node.children.length > 0;

  const handleToggle = () => setExpanded((prev) => !prev);

  const isSelected = selectedId === node.id;

  const handleDragOver = (e: React.DragEvent) => {
    if (!draggedNode || draggedNode.id === node.id) return;
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (draggedNode && draggedNode.id !== node.id) {
      onDrop(node);
    }
  };

  return (
    <li className="menu-tree-node">
      <div
        className={`menu-tree-node-row${isSelected ? ' selected' : ''}${dragOver ? ' drag-over' : ''}`}
        draggable
        onDragStart={() => onDragStart(node)}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => onSelect(node.id)}
      >
        {/* Expand / Collapse toggle */}
        <button
          className={`expand-btn${!hasChildren ? ' placeholder' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) handleToggle();
          }}
          disabled={!hasChildren}
        >
          {hasChildren ? (expanded ? '▼' : '▶') : ''}
        </button>

        {/* Name */}
        <span className={`node-name${!node.isActive ? ' inactive' : ''}`}>
          {node.name}
        </span>

        {/* Actions (visible on hover) */}
        <div className="node-actions">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAddChild(node.id);
            }}
            title="Add child"
          >
            + Add
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(node);
            }}
            title="Edit"
          >
            ✎
          </button>
          <button
            className="delete-btn"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node);
            }}
            title="Delete"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Children (recursive) */}
      {hasChildren && expanded && (
        <ul>
          {node.children.map((child) => (
            <MenuTreeNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
              onDragStart={onDragStart}
              onDrop={onDrop}
              draggedNode={draggedNode}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

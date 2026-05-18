import { useState, useEffect, useCallback } from 'react';
import { menuApi } from '../api/menuApi';
import type { Menu } from '../types/menu';
import { MenuTreeNode } from './MenuTreeNode';
import { AddMenuDialog } from './AddMenuDialog';
import './MenuTree.css';

export function MenuTree() {
  const [tree, setTree] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<Menu | null>(null);
  const [parentId, setParentId] = useState<string | null>(null);

  // Drag state
  const [draggedNode, setDraggedNode] = useState<Menu | null>(null);

  // ─── Data Fetching ──────────────────────────────

  const fetchTree = useCallback(async () => {
    try {
      setLoading(true);
      const data = await menuApi.getTree();
      setTree(data);
      setError('');
    } catch {
      setError('Failed to load menu tree. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  // ─── CRUD Handlers ──────────────────────────────

  const handleAddRoot = () => {
    setEditingNode(null);
    setParentId(null);
    setDialogOpen(true);
  };

  const handleAddChild = (id: string) => {
    setEditingNode(null);
    setParentId(id);
    setDialogOpen(true);
  };

  const handleEdit = (node: Menu) => {
    setEditingNode(node);
    setParentId(null);
    setDialogOpen(true);
  };

  const handleDialogSubmit = async (data: {
    name: string;
    slug: string;
    isActive: boolean;
  }) => {
    try {
      if (editingNode) {
        // Update
        await menuApi.update(editingNode.id, {
          name: data.name,
          slug: data.slug || undefined,
          isActive: data.isActive,
        });
      } else {
        // Create
        await menuApi.create({
          name: data.name,
          slug: data.slug || undefined,
          parentId: parentId,
          isActive: data.isActive,
        });
      }
      await fetchTree();
    } catch {
      setError('Operation failed. Please try again.');
    }
  };

  const handleDelete = async (node: Menu) => {
    const confirmed = window.confirm(
      `Delete "${node.name}"${node.children?.length ? ' and all its children' : ''}?`,
    );
    if (!confirmed) return;

    try {
      await menuApi.remove(node.id);
      if (selectedId === node.id) setSelectedId(null);
      await fetchTree();
    } catch {
      setError('Failed to delete. Please try again.');
    }
  };

  // ─── Drag & Drop ────────────────────────────────

  const handleDragStart = (node: Menu) => {
    setDraggedNode(node);
  };

  const handleDrop = async (targetNode: Menu) => {
    if (!draggedNode || draggedNode.id === targetNode.id) return;

    try {
      // Move the dragged item under the target node
      // Place at position 0 (first child) under the target
      const targetChildren = targetNode.children || [];
      // Shift existing children orders
      for (let i = targetChildren.length - 1; i >= 0; i--) {
        await menuApi.reorder(targetChildren[i].id, i + 1);
      }

      await menuApi.move(draggedNode.id, {
        newParentId: targetNode.id,
        newOrder: 0,
      });

      setDraggedNode(null);
      await fetchTree();
    } catch {
      setError('Failed to move item. Please try again.');
    }
  };

  // ─── Render ─────────────────────────────────────

  if (loading) return <div className="loading">Loading menu tree...</div>;

  return (
    <div className="menu-tree-app">
      <h1>🗂 Menu Tree System</h1>

      {error && <p className="error-text" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="toolbar">
        <button className="primary" onClick={handleAddRoot}>
          + Add Root Item
        </button>
        <button onClick={fetchTree}>🔄 Refresh</button>
      </div>

      {tree.length === 0 ? (
        <div className="empty">
          No menu items yet. Click <strong>"+ Add Root Item"</strong> to get
          started.
        </div>
      ) : (
        <ul className="menu-tree">
          {tree.map((node) => (
            <MenuTreeNode
              key={node.id}
              node={node}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onAddChild={handleAddChild}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onDragStart={handleDragStart}
              onDrop={handleDrop}
              draggedNode={draggedNode}
            />
          ))}
        </ul>
      )}

      <p className="drag-hint">
        💡 Tip: Drag and drop items onto another item to make it a child.
      </p>

      <AddMenuDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleDialogSubmit}
        initial={editingNode}
      />
    </div>
  );
}

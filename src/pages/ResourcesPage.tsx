import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  Plus,
  Search,
  Star,
  Trash2,
  Youtube,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import type { Resource, ResourceType } from '../types';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Modal,
  Select,
  Textarea,
} from '../components/ui/primitives';

const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  website: 'Website URL',
  youtube: 'YouTube Video / Playlist',
  article: 'Article',
  course: 'Course',
  pdf_reference: 'PDF Link Reference',
};

function TypeIcon({ type }: { type: ResourceType }) {
  const cls = 'h-4 w-4 text-[#34483C] shrink-0';
  switch (type) {
    case 'youtube':
      return <Youtube className={cls} />;
    case 'course':
      return <GraduationCap className={cls} />;
    case 'pdf_reference':
      return <FileText className={cls} />;
    case 'article':
      return <BookMarked className={cls} />;
    default:
      return <Globe className={cls} />;
  }
}

export function ResourcesPage() {
  const { resources, goals, habits, tasks, saveResource, deleteResource } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ResourceType>('all');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Resource | null>(null);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<ResourceType>('website');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Career & Study');
  const [collection, setCollection] = useState('General Library');
  const [tagsText, setTagsText] = useState('');
  const [linkedGoalId, setLinkedGoalId] = useState('');
  const [linkedHabitId, setLinkedHabitId] = useState('');
  const [linkedTaskId, setLinkedTaskId] = useState('');

  const collections = useMemo(() => {
    const set = new Set(resources.map((r) => r.collection).filter(Boolean));
    return Array.from(set).sort();
  }, [resources]);

  const filteredResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (favoritesOnly && !r.isFavorite) return false;
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (collectionFilter !== 'all' && r.collection !== collectionFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.collection.toLowerCase().includes(q) ||
        r.url.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [resources, search, typeFilter, collectionFilter, favoritesOnly]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setUrl('');
    setType('article');
    setDescription('');
    setCategory('Career & Study');
    setCollection(collectionFilter !== 'all' ? collectionFilter : 'General Library');
    setTagsText('');
    setLinkedGoalId('');
    setLinkedHabitId('');
    setLinkedTaskId('');
    setModalOpen(true);
  };

  const openEdit = (r: Resource) => {
    setEditing(r);
    setTitle(r.title);
    setUrl(r.url);
    setType(r.type);
    setDescription(r.description);
    setCategory(r.category);
    setCollection(r.collection);
    setTagsText(r.tags.join(', '));
    setLinkedGoalId(r.linkedGoalId || '');
    setLinkedHabitId(r.linkedHabitId || '');
    setLinkedTaskId(r.linkedTaskId || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    const normalizedUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    const parsedTags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);

    await saveResource({
      id: editing?.id,
      title: title.trim(),
      url: normalizedUrl,
      type,
      description: description.trim(),
      category: category.trim() || 'General',
      collection: collection.trim() || 'General Library',
      tags: parsedTags,
      isFavorite: editing?.isFavorite ?? false,
      linkedGoalId: linkedGoalId || null,
      linkedHabitId: linkedHabitId || null,
      linkedTaskId: linkedTaskId || null,
    });
    setModalOpen(false);
  };

  const toggleFavorite = async (r: Resource) => {
    await saveResource({ ...r, isFavorite: !r.isFavorite });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#223027]">Resource Library</h1>
          <p className="text-sm text-[#5C6B61] mt-1">
            Organize websites, YouTube courses, articles, and external PDF links by collection and connect them to goals or habits.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Save Resource</span>
        </Button>
      </div>

      {/* Search & Filter Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="h-4 w-4 text-[#7D8C82] absolute left-3.5 top-3" />
          <Input
            aria-label="Search resources"
            placeholder="Search titles, tags, notes, or URLs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="md:col-span-3">
          <Select
            aria-label="Filter by collection"
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value)}
          >
            <option value="all">All collections</option>
            {collections.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <div className="md:col-span-2">
          <Select
            aria-label="Filter by resource type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ResourceType)}
          >
            <option value="all">All types</option>
            {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((k) => (
              <option key={k} value={k}>
                {RESOURCE_TYPE_LABELS[k]}
              </option>
            ))}
          </Select>
        </div>
        <div className="md:col-span-2">
          <Button
            variant={favoritesOnly ? 'peach' : 'outline'}
            className="w-full"
            onClick={() => setFavoritesOnly((f) => !f)}
          >
            <Star className={`h-4 w-4 ${favoritesOnly ? 'fill-[#223027]' : ''}`} />
            <span>Favorites</span>
          </Button>
        </div>
      </div>

      {filteredResources.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" />}
          title="No matching resources"
          description="Save articles, YouTube tutorials, courses, or external PDF reference URLs (zero paid storage required) and link them to your goals."
          actionLabel="Add Resource Link"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredResources.map((res) => {
            const goal = goals.find((g) => g.id === res.linkedGoalId);
            const habit = habits.find((h) => h.id === res.linkedHabitId);
            const task = tasks.find((t) => t.id === res.linkedTaskId);

            return (
              <Card key={res.id} className="p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="mt-0.5 h-8 w-8 rounded-xl bg-[#E8F0E5] flex items-center justify-center shrink-0">
                        <TypeIcon type={res.type} />
                      </div>
                      <div className="min-w-0">
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-display text-base font-semibold text-[#223027] hover:text-[#34483C] hover:underline inline-flex items-center gap-1.5"
                        >
                          <span className="break-words">{res.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#6B7A70]" />
                        </a>
                        <p className="text-xs text-[#5C6B61] mt-0.5">
                          {RESOURCE_TYPE_LABELS[res.type]} · {res.collection} · {res.category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(res)}
                        aria-label={res.isFavorite ? `Remove ${res.title} from favorites` : `Favorite ${res.title}`}
                        className="p-2 rounded-lg text-[#B57352] hover:bg-[#F9ECE4] cursor-pointer"
                      >
                        <Star className={`h-4 w-4 ${res.isFavorite ? 'fill-[#B57352]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(res)}
                        aria-label={`Edit ${res.title}`}
                        className="p-2 rounded-lg text-[#5C6B61] hover:bg-[#EFECE0] cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteResource(res.id)}
                        aria-label={`Delete ${res.title}`}
                        className="p-2 rounded-lg text-[#8A4D45] hover:bg-[#FDF2F0] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {res.description && (
                    <p className="text-xs text-[#5C6B61] mt-3 leading-relaxed">{res.description}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EFECE0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7A70]">
                  <span>
                    {res.tags.length > 0 ? res.tags.map((t) => `#${t}`).join(' · ') : 'No tags'}
                  </span>
                  {(goal || habit || task) && (
                    <span className="text-[#34483C] font-medium">
                      {[
                        goal ? `Goal: ${goal.title}` : null,
                        habit ? `Habit: ${habit.name}` : null,
                        task ? `Task: ${task.title}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Resource' : 'Save Resource Link'}
        description="PDF references store a link to an external URL or Google Drive/local path—no paid cloud file storage is used."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="res-title">Title</Label>
            <Input
              id="res-title"
              required
              maxLength={180}
              placeholder="e.g. Python Data Science Handbook"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Label htmlFor="res-url">URL / Reference link</Label>
              <Input
                id="res-url"
                required
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="res-type">Type</Label>
              <Select
                id="res-type"
                value={type}
                onChange={(e) => setType(e.target.value as ResourceType)}
              >
                {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((k) => (
                  <option key={k} value={k}>
                    {RESOURCE_TYPE_LABELS[k]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="res-desc">Description</Label>
            <Textarea
              id="res-desc"
              maxLength={800}
              placeholder="Key takeaways or chapters to review"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="res-col">Collection / Folder</Label>
              <Input
                id="res-col"
                maxLength={80}
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="res-cat">Category</Label>
              <Input
                id="res-cat"
                maxLength={60}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="res-tags">Tags (comma-separated)</Label>
            <Input
              id="res-tags"
              placeholder="python, statistics, sql"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="res-goal">Link goal</Label>
              <Select
                id="res-goal"
                value={linkedGoalId}
                onChange={(e) => setLinkedGoalId(e.target.value)}
              >
                <option value="">None</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="res-habit">Link habit</Label>
              <Select
                id="res-habit"
                value={linkedHabitId}
                onChange={(e) => setLinkedHabitId(e.target.value)}
              >
                <option value="">None</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="res-task">Link task</Label>
              <Select
                id="res-task"
                value={linkedTaskId}
                onChange={(e) => setLinkedTaskId(e.target.value)}
              >
                <option value="">None</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE0]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Save Resource'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

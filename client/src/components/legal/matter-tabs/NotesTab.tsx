/**
 * LegalFlow - Matter Notes Tab
 * Rich text notes with categories, search, and collaboration
 */

import React, { useState, useEffect, useRef } from 'react';
import { FileText, Plus, Search, Pin, Edit, Trash2, Tag, Clock, User, Filter, AlertTriangle } from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { LegalInput } from '../ui/LegalInput';
import { LegalSelect } from '../ui/LegalSelect';
import { LegalTextarea } from '../ui/LegalTextarea';
import { LegalModal } from '../ui/LegalModal';
import { formatDateTime } from '@/lib/legalTheme';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '../ui/LegalToast';
import { legalApi } from '@/services/legalApi';
import { useAuth } from '@/contexts/AuthContext';

// ============================================================================
// TYPES
// ============================================================================

interface Note {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  tags: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
  isPinned: boolean;
}

type NoteCategory =
  | 'case-strategy'
  | 'research'
  | 'client-communication'
  | 'meeting-notes'
  | 'discovery'
  | 'settlement'
  | 'general';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockNotes: Note[] = [
  {
    id: '1',
    title: 'Case Strategy Session - December 2024',
    content: `# Case Strategy Overview

## Key Points Discussed
- Client is willing to settle for no less than $400,000
- Medical records show clear evidence of permanent injury
- Need to emphasize loss of future earning capacity
- Expert witness testimony will be crucial

## Next Steps
1. Depose defendant's medical expert
2. Prepare settlement demand package
3. Schedule mediation for January 2025

## Important Dates
- Discovery deadline: January 15, 2025
- Expert designation: February 1, 2025
- Mediation scheduled: February 15, 2025`,
    category: 'case-strategy',
    tags: ['settlement', 'mediation', 'expert-witness'],
    author: 'Sarah Johnson',
    createdAt: '2024-12-20T14:30:00Z',
    updatedAt: '2024-12-23T10:15:00Z',
    isPinned: true,
  },
  {
    id: '2',
    title: 'Legal Research: Comparative Negligence',
    content: `Research on California's pure comparative negligence standard.

Key Cases:
- Li v. Yellow Cab Co. (1975) - Established pure comparative negligence
- Alvis v. County of Ventura (2009) - Application in government liability cases

Main Findings:
California follows pure comparative negligence, meaning plaintiff can recover even if 99% at fault. However, damages are reduced by plaintiff's percentage of fault.

Application to Our Case:
Defense may argue client was 30% at fault for not wearing seatbelt. Need to prepare counter-arguments about causation and primary liability.`,
    category: 'research',
    tags: ['comparative-negligence', 'california-law', 'liability'],
    author: 'Michael Chen',
    createdAt: '2024-12-18T09:00:00Z',
    updatedAt: '2024-12-18T09:00:00Z',
    isPinned: true,
  },
  {
    id: '3',
    title: 'Client Meeting Notes - Initial Consultation',
    content: `Client: John Smith
Date: December 15, 2024

Background:
- Rear-ended at red light on Highway 101
- Suffered whiplash, back injuries, and herniated disc
- Had to take 3 months off work
- Total medical bills: $45,000 to date

Client's Concerns:
- Worried about ongoing medical treatment costs
- Concerned about ability to return to construction work
- Wants to avoid lengthy litigation if possible

Assessment:
Strong liability case. Defendant was clearly at fault (police report confirms). Medical evidence is solid. Client is credible and sympathetic.

Recommended Approach:
Send demand letter for $500,000 after gathering all medical records. Be prepared for litigation if settlement negotiations fail.`,
    category: 'client-communication',
    tags: ['initial-consultation', 'case-assessment'],
    author: 'Sarah Johnson',
    createdAt: '2024-12-15T13:00:00Z',
    updatedAt: '2024-12-15T13:00:00Z',
    isPinned: false,
  },
  {
    id: '4',
    title: 'Discovery Planning',
    content: `Discovery Strategy for Smith v. Anderson

Interrogatories:
- Standard personal injury interrogatories (Form DISC-001)
- Special interrogatories about defendant's insurance coverage
- Questions about defendant's cellphone use at time of accident

Requests for Production:
- Defendant's cellphone records
- Insurance policy documents
- Vehicle maintenance records
- Any prior accidents or traffic violations

Depositions Needed:
1. Defendant (priority)
2. Investigating police officer
3. Defendant's insurance adjuster
4. Any eyewitnesses (if identified)

Timeline:
- Serve discovery: Week of January 6
- Responses due: 30 days after service
- Follow-up meet and confer: Mid-February`,
    category: 'discovery',
    tags: ['interrogatories', 'depositions', 'timeline'],
    author: 'Michael Chen',
    createdAt: '2024-12-22T11:30:00Z',
    updatedAt: '2024-12-22T11:30:00Z',
    isPinned: false,
  },
  {
    id: '5',
    title: 'Settlement Negotiation Notes',
    content: `Initial Demand: $500,000

Defense Response: $150,000 (too low)

Our Counter: $400,000 with breakdown:
- Medical expenses (past): $45,000
- Medical expenses (future): $60,000
- Lost wages (past): $25,000
- Lost earning capacity: $120,000
- Pain and suffering: $150,000

Defense seems willing to negotiate. Insurance adjuster indicated authority up to $300,000. Should push for $350,000-$375,000 range.

Client's bottom line: $400,000 (but may accept $375,000 if includes future medical costs).`,
    category: 'settlement',
    tags: ['negotiation', 'damages', 'settlement-authority'],
    author: 'Sarah Johnson',
    createdAt: '2024-12-21T16:45:00Z',
    updatedAt: '2024-12-23T14:20:00Z',
    isPinned: false,
  },
];

const noteCategories: { value: NoteCategory; label: string; color: string }[] = [
  { value: 'case-strategy', label: 'Case Strategy', color: 'text-purple-400' },
  { value: 'research', label: 'Legal Research', color: 'text-blue-400' },
  { value: 'client-communication', label: 'Client Communication', color: 'text-green-400' },
  { value: 'meeting-notes', label: 'Meeting Notes', color: 'text-amber-400' },
  { value: 'discovery', label: 'Discovery', color: 'text-cyan-400' },
  { value: 'settlement', label: 'Settlement', color: 'text-pink-400' },
  { value: 'general', label: 'General', color: 'text-gray-400' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const NotesTab: React.FC = () => {
  const { dataMode } = useLegalSettings();
  const { success: showSuccess, error: showError } = useToastActions();
  const { user } = useAuth();

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | NoteCategory>('all');
  const [showNewNote, setShowNewNote] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deleteConfirmNote, setDeleteConfirmNote] = useState<Note | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form refs for collecting data
  const titleRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLSelectElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const tagsRef = useRef<HTMLInputElement>(null);
  const pinnedRef = useRef<HTMLInputElement>(null);

  // Fetch notes
  useEffect(() => {
    const fetchNotes = async () => {
      setLoading(true);

      try {
        const response = await legalApi.getNotes(dataMode);

        if (response.success && response.data) {
          setNotes(response.data);
        } else {
          showError('Error', response.error || 'Failed to load notes');
        }
      } catch (error: any) {
        showError('Error', error.message || 'Failed to load notes');
      } finally {
        setLoading(false);
      }
    };

    fetchNotes();
  }, [dataMode, showError]);

  // Filter and search logic
  const filteredNotes = notes.filter((note) => {
    const matchesSearch =
      searchQuery === '' ||
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = filterCategory === 'all' || note.category === filterCategory;

    return matchesSearch && matchesCategory;
  });

  // Sort: pinned first, then by updated date
  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const getCategoryInfo = (category: NoteCategory) => {
    return noteCategories.find(c => c.value === category) || noteCategories[6];
  };

  const fetchNotes = async () => {
    try {
      const response = await legalApi.getNotes(dataMode);
      if (response.success && response.data) {
        setNotes(response.data);
      }
    } catch (error) {
      // Silent refresh - don't show error toast for background refresh
      console.error('Failed to refresh notes:', error);
    }
  };

  const handleTogglePin = async (noteId: string) => {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    try {
      const response = await legalApi.updateNote(dataMode, noteId, {
        isPinned: !note.isPinned,
      });

      if (response.success) {
        // Optimistically update local state
        setNotes(prevNotes =>
          prevNotes.map(n => (n.id === noteId ? { ...n, isPinned: !n.isPinned } : n))
        );
        showSuccess(
          note.isPinned ? 'Note Unpinned' : 'Note Pinned',
          note.isPinned ? 'Note removed from pinned items' : 'Note pinned to top'
        );
      } else {
        showError('Error', response.error || 'Failed to update note');
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to update note');
    }
  };

  const handleDeleteNote = (note: Note) => {
    setDeleteConfirmNote(note);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmNote) return;

    try {
      const response = await legalApi.deleteNote(dataMode, deleteConfirmNote.id);

      if (response.success) {
        setNotes(prevNotes => prevNotes.filter(n => n.id !== deleteConfirmNote.id));
        showSuccess('Note Deleted', 'Note has been permanently deleted');
        setDeleteConfirmNote(null);
      } else {
        showError('Error', response.error || 'Failed to delete note');
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to delete note');
    }
  };

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setShowNewNote(true);
  };

  const handleSaveNote = async () => {
    if (!titleRef.current || !contentRef.current || !categoryRef.current || !tagsRef.current || !pinnedRef.current) {
      showError('Error', 'Form data not available');
      return;
    }

    const title = titleRef.current.value.trim();
    const content = contentRef.current.value.trim();
    const category = categoryRef.current.value as NoteCategory;
    const tags = tagsRef.current.value
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);
    const isPinned = pinnedRef.current.checked;

    // Validation
    if (!title) {
      showError('Validation Error', 'Title is required');
      return;
    }
    if (!content) {
      showError('Validation Error', 'Content is required');
      return;
    }

    setIsSubmitting(true);

    try {
      if (editingNote) {
        // Update existing note
        const response = await legalApi.updateNote(dataMode, editingNote.id, {
          title,
          content,
          category,
          tags,
          isPinned,
        });

        if (response.success && response.data) {
          setNotes(prevNotes => prevNotes.map(n => (n.id === editingNote.id ? response.data! : n)));
          showSuccess('Note Updated', 'Note has been successfully updated');
          setShowNewNote(false);
          setEditingNote(null);
        } else {
          showError('Error', response.error || 'Failed to update note');
        }
      } else {
        // Create new note
        const authorName = user?.firstName && user?.lastName
          ? `${user.firstName} ${user.lastName}`
          : user?.username || 'Unknown User';

        const response = await legalApi.createNote(dataMode, {
          title,
          content,
          category,
          tags,
          isPinned,
          author: authorName,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });

        if (response.success && response.data) {
          setNotes(prevNotes => [response.data!, ...prevNotes]);
          showSuccess('Note Created', 'New note has been created successfully');
          setShowNewNote(false);
        } else {
          showError('Error', response.error || 'Failed to create note');
        }
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to save note');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filter Bar */}
      <LegalCard>
        <div className="p-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-legal-text-muted" />
              <LegalInput
                placeholder="Search notes by title, content, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-legal-text-muted" />
              <LegalSelect
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as any)}
              >
                <option value="all">All Categories</option>
                {noteCategories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </LegalSelect>
            </div>
            <LegalButton
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingNote(null);
                setShowNewNote(true);
              }}
            >
              New Note
            </LegalButton>
          </div>
        </div>
      </LegalCard>

      {/* Notes Grid */}
      {sortedNotes.length === 0 ? (
        <LegalCard>
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-legal-text-muted mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-legal-text-primary mb-2">No notes found</h3>
            <p className="text-sm text-legal-text-muted mb-4">
              {searchQuery || filterCategory !== 'all'
                ? 'Try adjusting your search or filter criteria'
                : 'Create your first note to get started'}
            </p>
            {!searchQuery && filterCategory === 'all' && (
              <LegalButton
                variant="primary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => setShowNewNote(true)}
              >
                Create Note
              </LegalButton>
            )}
          </div>
        </LegalCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sortedNotes.map((note) => {
            const categoryInfo = getCategoryInfo(note.category);
            return (
              <LegalCard
                key={note.id}
                variant={note.isPinned ? 'premium' : 'default'}
                className="cursor-pointer hover:border-legal-primary transition-colors"
                onClick={() => setSelectedNote(note)}
              >
                <div className="p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {note.isPinned && (
                          <Pin className="w-4 h-4 text-legal-gold fill-legal-gold" />
                        )}
                        <h3 className="text-base font-semibold text-legal-text-primary line-clamp-1">
                          {note.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-legal-text-muted">
                        <User className="w-3 h-3" />
                        <span>{note.author}</span>
                        <span>•</span>
                        <Clock className="w-3 h-3" />
                        <span>{formatDateTime(note.updatedAt)}</span>
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => handleTogglePin(note.id)}
                        className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
                        aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                      >
                        <Pin className={`w-4 h-4 ${note.isPinned ? 'text-legal-gold fill-legal-gold' : 'text-legal-text-muted'}`} />
                      </button>
                      <button
                        onClick={() => handleEditNote(note)}
                        className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
                        aria-label="Edit note"
                      >
                        <Edit className="w-4 h-4 text-legal-primary" />
                      </button>
                      <button
                        onClick={() => handleDeleteNote(note)}
                        className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>

                  {/* Category */}
                  <div className="mb-3">
                    <LegalBadge variant="ghost" size="sm">
                      <Tag className={`w-3 h-3 ${categoryInfo.color}`} />
                      <span className={categoryInfo.color}>{categoryInfo.label}</span>
                    </LegalBadge>
                  </div>

                  {/* Content Preview */}
                  <p className="text-sm text-legal-text-secondary line-clamp-3 mb-3 whitespace-pre-wrap">
                    {note.content}
                  </p>

                  {/* Tags */}
                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {note.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-0.5 rounded-md bg-legal-surface-elevated text-xs text-legal-text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                      {note.tags.length > 3 && (
                        <span className="px-2 py-0.5 rounded-md bg-legal-surface-elevated text-xs text-legal-text-muted">
                          +{note.tags.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </LegalCard>
            );
          })}
        </div>
      )}

      {/* Note Detail Modal */}
      {selectedNote && (
        <LegalModal
          isOpen={true}
          onClose={() => setSelectedNote(null)}
          title={selectedNote.title}
          size="xl"
        >
          <div className="space-y-4">
            {/* Metadata */}
            <div className="flex items-center justify-between pb-4 border-b border-legal-border">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-legal-text-muted" />
                  <span className="text-sm text-legal-text-secondary">{selectedNote.author}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-legal-text-muted" />
                  <span className="text-sm text-legal-text-secondary">
                    Updated {formatDateTime(selectedNote.updatedAt)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getCategoryInfo(selectedNote.category) && (
                  <LegalBadge variant="ghost">
                    <Tag className={`w-3 h-3 ${getCategoryInfo(selectedNote.category).color}`} />
                    <span className={getCategoryInfo(selectedNote.category).color}>
                      {getCategoryInfo(selectedNote.category).label}
                    </span>
                  </LegalBadge>
                )}
                {selectedNote.isPinned && (
                  <LegalBadge variant="premium">
                    <Pin className="w-3 h-3" />
                    Pinned
                  </LegalBadge>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="prose prose-invert prose-sm max-w-none">
              <div className="p-4 rounded-lg bg-legal-surface-elevated">
                <pre className="text-sm text-legal-text-primary whitespace-pre-wrap font-sans leading-relaxed">
                  {selectedNote.content}
                </pre>
              </div>
            </div>

            {/* Tags */}
            {selectedNote.tags.length > 0 && (
              <div>
                <label className="text-xs text-legal-text-muted uppercase tracking-wide mb-2 block">
                  Tags
                </label>
                <div className="flex flex-wrap gap-2">
                  {selectedNote.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 rounded-lg bg-legal-surface-elevated text-sm text-legal-text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-legal-border">
              <LegalButton
                variant="secondary"
                leftIcon={<Edit className="w-4 h-4" />}
                onClick={() => {
                  setSelectedNote(null);
                  handleEditNote(selectedNote);
                }}
              >
                Edit Note
              </LegalButton>
              <LegalButton variant="ghost" onClick={() => setSelectedNote(null)}>
                Close
              </LegalButton>
            </div>
          </div>
        </LegalModal>
      )}

      {/* New/Edit Note Modal */}
      <LegalModal
        isOpen={showNewNote}
        onClose={() => {
          setShowNewNote(false);
          setEditingNote(null);
        }}
        title={editingNote ? 'Edit Note' : 'New Note'}
        size="xl"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Title</label>
            <LegalInput
              ref={titleRef}
              placeholder="Enter a descriptive title..."
              defaultValue={editingNote?.title}
            />
          </div>

          <div>
            <label className="legal-label">Category</label>
            <LegalSelect ref={categoryRef} defaultValue={editingNote?.category || 'general'}>
              {noteCategories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </LegalSelect>
          </div>

          <div>
            <label className="legal-label">Content</label>
            <LegalTextarea
              ref={contentRef}
              rows={16}
              placeholder="Write your note here... Supports markdown formatting."
              defaultValue={editingNote?.content}
              className="font-mono text-sm"
            />
            <p className="text-xs text-legal-text-muted mt-1">
              Tip: Use markdown formatting for headers (#), lists (-), and emphasis (*bold* _italic_)
            </p>
          </div>

          <div>
            <label className="legal-label">Tags (comma-separated)</label>
            <LegalInput
              ref={tagsRef}
              placeholder="e.g., settlement, mediation, expert-witness"
              defaultValue={editingNote?.tags.join(', ')}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={pinnedRef}
              type="checkbox"
              id="pin-note"
              defaultChecked={editingNote?.isPinned}
              className="rounded"
            />
            <label htmlFor="pin-note" className="text-sm text-legal-text-primary flex items-center gap-1">
              <Pin className="w-4 h-4 text-legal-gold" />
              Pin this note to the top
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setShowNewNote(false);
                setEditingNote(null);
              }}
              disabled={isSubmitting}
            >
              Cancel
            </LegalButton>
            <LegalButton variant="primary" onClick={handleSaveNote} disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editingNote ? 'Update Note' : 'Create Note'}
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Delete Confirmation Modal */}
      {deleteConfirmNote && (
        <LegalModal
          isOpen={true}
          onClose={() => setDeleteConfirmNote(null)}
          title="Delete Note"
          size="sm"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-red-500/20">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-legal-text-primary mb-2">
                  Are you sure you want to delete this note?
                </p>
                <p className="text-sm font-semibold text-legal-text-primary mb-1">
                  "{deleteConfirmNote.title}"
                </p>
                <p className="text-xs text-legal-text-muted">
                  This action cannot be undone. The note will be permanently deleted.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-legal-border">
              <LegalButton variant="ghost" onClick={() => setDeleteConfirmNote(null)}>
                Cancel
              </LegalButton>
              <LegalButton variant="danger" onClick={confirmDelete}>
                Delete Note
              </LegalButton>
            </div>
          </div>
        </LegalModal>
      )}
    </div>
  );
};

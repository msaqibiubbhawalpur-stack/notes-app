import { useState, useEffect } from 'react'
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  where,
} from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { auth, db } from './firebase'
import './App.css'

const CARD_BACKGROUNDS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
  'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
  'linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)',
]

function randomBackground() {
  return CARD_BACKGROUNDS[Math.floor(Math.random() * CARD_BACKGROUNDS.length)]
}

function NotesApp({ user }) {
  const [notes, setNotes] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [indexUrl, setIndexUrl] = useState(null)

  useEffect(() => {
    setLoading(true)
    const notesQuery = query(
      collection(db, 'notes'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
    )

    const unsubscribe = onSnapshot(
      notesQuery,
      (snapshot) => {
        const notesData = snapshot.docs.map((snapshotDoc) => ({
          id: snapshotDoc.id,
          ...snapshotDoc.data(),
        }))
        setNotes(notesData)
        setLoading(false)
        setError(null)
        setIndexUrl(null)
      },
      (err) => {
        console.error('Firestore error:', err)
        setLoading(false)
        const needsIndex =
          err.code === 'failed-precondition' ||
          err.message?.includes('index')
        if (needsIndex) {
          const linkFromFirebase = err.message?.match(
            /https:\/\/console\.firebase\.google\.com[^\s)]+/,
          )?.[0]
          setIndexUrl(
            linkFromFirebase ??
              'https://console.firebase.google.com/project/notes-app-dfcb6/firestore/indexes',
          )
          setError(
            'Firestore needs a composite index on userId + createdAt. Create it using the link below, or run npm run deploy:indexes after firebase login.',
          )
        } else {
          setIndexUrl(null)
          setError(
            'Could not load notes. Check Firebase Auth, Firestore rules, and that the composite index is deployed.',
          )
        }
      },
    )

    return unsubscribe
  }, [user.uid])

  const filteredNotes = notes.filter((note) =>
    note.title.toLowerCase().includes(searchQuery.toLowerCase().trim()),
  )

  async function handleAddNote(e) {
    e.preventDefault()
    const title = newTitle.trim()
    const content = newContent.trim()
    if (!title && !content) return

    setSaving(true)
    setError(null)
    try {
      await addDoc(collection(db, 'notes'), {
        title: title || 'Untitled',
        content,
        background: randomBackground(),
        createdAt: Date.now(),
        userId: user.uid,
      })
      setNewTitle('')
      setNewContent('')
    } catch (err) {
      console.error('Add note error:', err)
      setError('Failed to save note.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteNote(id) {
    setError(null)
    try {
      await deleteDoc(doc(db, 'notes', id))
    } catch (err) {
      console.error('Delete note error:', err)
      setError('Failed to delete note.')
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth)
    } catch (err) {
      console.error('Logout error:', err)
      setError('Failed to sign out.')
    }
  }

  const isSearching = searchQuery.trim().length > 0
  const showEmpty = !loading && filteredNotes.length === 0

  return (
    <div className="app">
      <header className="header">
        <div className="header__inner header__inner--wide">
          <div className="header__top">
            <div className="header__brand">
              <span className="header__icon" aria-hidden="true">
                ✦
              </span>
              <h1 className="header__title">My Notes</h1>
            </div>
            <div className="header__actions">
              <span className="header__email" title={user.email}>
                {user.email}
              </span>
              <button
                type="button"
                className="header__logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </div>
          <p className="header__subtitle">Your private notes, synced to the cloud</p>
          <div className="header__stats">
            <span className="header__count">
              <strong>{notes.length}</strong>
              {notes.length === 1 ? ' note' : ' notes'}
            </span>
          </div>
        </div>
      </header>

      <main className="main">
        {error && (
          <div className="banner banner--error" role="alert">
            <p className="banner__text">{error}</p>
            {indexUrl && (
              <a
                className="banner__link"
                href={indexUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Create Firestore index in Firebase Console
              </a>
            )}
          </div>
        )}

        <section className="composer" aria-label="Create a new note">
          <form className="composer__form" onSubmit={handleAddNote}>
            <input
              type="text"
              className="composer__input"
              placeholder="Note title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              aria-label="Note title"
              disabled={saving}
            />
            <textarea
              className="composer__textarea"
              placeholder="Write your thoughts here..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              rows={3}
              aria-label="Note content"
              disabled={saving}
            />
            <button type="submit" className="composer__btn" disabled={saving}>
              <span className="composer__btn-icon" aria-hidden="true">
                +
              </span>
              {saving ? 'Saving...' : 'Add Note'}
            </button>
          </form>
        </section>

        <section className="toolbar" aria-label="Search notes">
          <div className="search">
            <span className="search__icon" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              className="search__input"
              placeholder="Search by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search notes by title"
            />
            {searchQuery && (
              <button
                type="button"
                className="search__clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>
          {isSearching && !loading && (
            <p className="toolbar__hint">
              {filteredNotes.length} match{filteredNotes.length !== 1 ? 'es' : ''}{' '}
              found
            </p>
          )}
        </section>

        {loading ? (
          <div className="loading" role="status" aria-live="polite">
            <span className="loading__spinner" aria-hidden="true" />
            <p>Loading your notes...</p>
          </div>
        ) : showEmpty ? (
          <div className="empty" role="status">
            <div className="empty__illustration" aria-hidden="true">
              <span className="empty__paper">📄</span>
              <span className="empty__sparkle">✨</span>
            </div>
            <h2 className="empty__title">
              {notes.length === 0
                ? 'No notes yet'
                : 'No matching notes'}
            </h2>
            <p className="empty__text">
              {notes.length === 0
                ? 'Start by adding your first note above — your ideas deserve a home.'
                : 'Try a different search term or clear the search to see all notes.'}
            </p>
          </div>
        ) : (
          <ul className="notes-grid">
            {filteredNotes.map((note, index) => (
              <li
                key={note.id}
                className="note-card"
                style={{
                  '--card-bg': note.background,
                  '--stagger': `${Math.min(index, 12) * 50}ms`,
                }}
              >
                <article className="note-card__inner">
                  <header className="note-card__header">
                    <h2 className="note-card__title">{note.title}</h2>
                    <button
                      type="button"
                      className="note-card__delete"
                      onClick={() => handleDeleteNote(note.id)}
                      aria-label={`Delete note: ${note.title}`}
                    >
                      <span aria-hidden="true">🗑</span>
                    </button>
                  </header>
                  {note.content && (
                    <p className="note-card__content">{note.content}</p>
                  )}
                  <footer className="note-card__footer">
                    <time
                      className="note-card__date"
                      dateTime={new Date(note.createdAt).toISOString()}
                    >
                      {new Date(note.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </time>
                  </footer>
                </article>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}

export default NotesApp

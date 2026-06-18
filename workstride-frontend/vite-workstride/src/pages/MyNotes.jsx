import React, { useState, useEffect, useCallback } from 'react';
import FullPageEditor from './TextEditor';
import { fetchUserNote, saveUserNote } from '../api/notesApi';
import { useAuth } from '../context/AuthContext';

const MyNotesPage = () => {
    const { user } = useAuth();
    const [notesContent, setNotesContent] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState('Loading...');
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    // ----------------------------------------------------
    // 1. Fetch data from DB on mount
    // ----------------------------------------------------
    const loadNote = useCallback(async () => {
        setSaveStatus('Loading...');
        try {
            const response = await fetchUserNote();
            console.log('📥 [MyNotes] Full API response:', response);

            // FIX: Access the correct property path
            const content = response.data?.content || response.content || '';
            console.log('📥 [MyNotes] Extracted content:', content);

            setNotesContent(content);
            setSaveStatus('Loaded.');
            setHasUnsavedChanges(false);
        } catch (error) {
            console.error("Failed to load note:", error);
            setNotesContent('');
            setSaveStatus('Error loading note!');
        }
    }, []);

    // ----------------------------------------------------
    // 2. Save content to DB
    // ----------------------------------------------------
    const handleSave = useCallback(async (content) => {
        if (isSaving || content === null) return;

        console.log('💾 [MyNotes] Saving content:', content ? `"${content.substring(0, 50)}..."` : 'EMPTY');

        // Don't save empty content
        if (!content || content.trim() === '') {
            console.log('⚠️ [MyNotes] Content is empty, not saving');
            setSaveStatus('Nothing to save');
            return;
        }

        setIsSaving(true);
        setSaveStatus('Saving...');
        try {
            await saveUserNote(content);
            setSaveStatus('Saved!');
            setHasUnsavedChanges(false);
        } catch (error) {
            setSaveStatus('Save Error!');
            console.error("Failed to save note:", error);
        } finally {
            setIsSaving(false);
        }
    }, [isSaving]);

    // ----------------------------------------------------
    // 3. Manual Save Button Handler
    // ----------------------------------------------------
    const handleManualSave = async () => {
        if (notesContent === null) return;

        console.log('🖱️ [MyNotes] Manual save triggered');
        console.log('📝 [MyNotes] Current content:', notesContent ? `Length: ${notesContent.length}` : 'EMPTY');

        await handleSave(notesContent);
    };

    // Initial Load
    useEffect(() => {
        loadNote();
    }, [loadNote]);

    // Autosave Debounce Logic - IMPROVED
    useEffect(() => {
        if (notesContent !== null && hasUnsavedChanges) {
            setSaveStatus('Unsaved changes...');

            const handler = setTimeout(() => {
                console.log('⏰ [MyNotes] Autosave triggered');
                handleSave(notesContent);
            }, 3000);

            return () => {
                clearTimeout(handler);
            };
        }
    }, [notesContent, hasUnsavedChanges, handleSave]);

    const handleContentChange = (content) => {
        console.log('📝 [MyNotes] Editor content changed:', content ? `Length: ${content.length}` : 'EMPTY');
        setNotesContent(content);

        // Only set unsaved changes if content is not empty
        if (content && content.trim() !== '') {
            setHasUnsavedChanges(true);
        }
    };

    // Debug: Log current state
    useEffect(() => {
        console.log('🔍 [MyNotes] Current notesContent:', notesContent);
        console.log('🔍 [MyNotes] Has unsaved changes:', hasUnsavedChanges);
    }, [notesContent, hasUnsavedChanges]);

    if (notesContent === null) {
        return <div style={{ padding: '20px' }}>Loading Notes...</div>;
    }

    return (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Header with Save Button */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 20px',
                borderBottom: '1px solid #e0e0e0',
                background: '#f8f9fa'
            }}>
                <h2 style={{ margin: 0, fontSize: '1.5rem' }}>My Notes</h2>

                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    {/* Save Status */}
                    <span style={{
                        fontSize: '14px',
                        color: saveStatus.includes('Error') ? '#dc3545' :
                            saveStatus.includes('Saving') ? '#fd7e14' :
                                saveStatus.includes('Unsaved') ? '#fd7e14' :
                                    '#28a745',
                        fontWeight: saveStatus.includes('Unsaved') ? 'bold' : 'normal'
                    }}>
                        {saveStatus}
                    </span>

                    {/* Save Button */}
                    <button
                        onClick={handleManualSave}
                        disabled={isSaving || !hasUnsavedChanges || !notesContent.trim()}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: hasUnsavedChanges ? '#007bff' : '#6c757d',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: hasUnsavedChanges && !isSaving ? 'pointer' : 'not-allowed',
                            opacity: hasUnsavedChanges && !isSaving ? 1 : 0.6,
                            fontSize: '14px',
                            fontWeight: '500'
                        }}
                    >
                        {isSaving ? (
                            <>
                                <span>⏳ </span>
                                Saving...
                            </>
                        ) : (
                            <>
                                <span>💾 </span>
                                Save Changes
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Debug info - Optional, remove in production */}
            <div style={{
                padding: '5px 20px',
                fontSize: '11px',
                background: '#f5f5f5',
                borderBottom: '1px solid #ddd',
                display: 'flex',
                gap: '15px',
                color: '#666'
            }}>
                <span>Content length: {notesContent.length}</span>
                <span>Has changes: {hasUnsavedChanges ? 'Yes' : 'No'}</span>
                <span>Can save: {(!isSaving && hasUnsavedChanges && notesContent.trim()) ? 'Yes' : 'No'}</span>
            </div>

            {/* Editor */}
            <div style={{ flex: 1, minHeight: 0 }}> {/* This makes editor take remaining space */}
                <FullPageEditor
                    value={notesContent}
                    onChange={handleContentChange}
                />
            </div>

            {/* Footer with Instructions */}
            <div style={{
                padding: '10px 20px',
                borderTop: '1px solid #e0e0e0',
                background: '#f8f9fa',
                fontSize: '12px',
                color: '#666'
            }}>
                <p style={{ margin: 0 }}>
                    💡 <strong>Tip:</strong> Changes are auto-saved after 3 seconds, or click "Save Changes" to save immediately.
                </p>
            </div>
        </div>
    );
};

export default MyNotesPage;
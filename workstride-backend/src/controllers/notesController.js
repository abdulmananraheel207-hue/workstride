import db from '../../db.js';

// Get user's own notes
const getUserNotes = async (req, res) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;

        console.log('📥 GET Notes - User:', userId, 'Company:', companyId);

        const [results] = await db.execute(
            `SELECT note_id, content, created_at, updated_at 
             FROM notes 
             WHERE user_id = ? AND company_id = ?`,
            [userId, companyId]
        );

        console.log('📊 GET Notes - Found:', results.length, 'notes');

        if (results.length === 0) {
            return res.json({
                success: true,
                data: {
                    content: '',
                    created_at: null,
                    updated_at: null
                }
            });
        }

        res.json({
            success: true,
            data: {
                content: results[0].content || '',
                created_at: results[0].created_at,
                updated_at: results[0].updated_at
            }
        });

    } catch (error) {
        console.error('Get user notes error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user notes'
        });
    }
};

// Save or update user notes
const saveUserNote = async (req, res) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;
        const { content } = req.body;

        console.log('💾 SAVE Notes - User:', userId, 'Company:', companyId);
        console.log('📝 Content received:', content);
        console.log('📦 Full request body:', JSON.stringify(req.body));

        if (content === undefined || content === null) {
            console.log('❌ Content is undefined or null');
            return res.status(400).json({
                success: false,
                error: 'Content is required'
            });
        }

        const contentString = String(content);

        if (contentString.trim() === '') {
            console.log('⚠️ Content is empty after trimming');
        }

        console.log('📝 Content to save (string):', contentString);

        // Use ON DUPLICATE KEY UPDATE for simplicity
        const [result] = await db.execute(
            `INSERT INTO notes (user_id, company_id, content) 
             VALUES (?, ?, ?) 
             ON DUPLICATE KEY UPDATE 
             content = VALUES(content), 
             updated_at = CURRENT_TIMESTAMP`,
            [userId, companyId, contentString]
        );

        console.log('✅ Save result - Insert ID:', result.insertId, 'Affected rows:', result.affectedRows);

        // Verify the save
        const [verifyResults] = await db.execute(
            `SELECT content FROM notes WHERE user_id = ? AND company_id = ?`,
            [userId, companyId]
        );

        console.log('🔍 Verification - Saved content:', verifyResults[0]?.content);

        res.json({
            success: true,
            message: 'Notes saved successfully',
            data: {
                note_id: result.insertId || 'updated',
                saved_content: verifyResults[0]?.content
            }
        });

    } catch (error) {
        console.error('❌ Save user notes error:', error);
        console.error('❌ Error stack:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Failed to save user notes: ' + error.message
        });
    }
};

// Delete user notes
const deleteUserNote = async (req, res) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;

        await db.execute(
            `DELETE FROM notes WHERE user_id = ? AND company_id = ?`,
            [userId, companyId]
        );

        res.json({
            success: true,
            message: 'Notes deleted successfully'
        });

    } catch (error) {
        console.error('Delete user notes error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete user notes'
        });
    }
};

export {
    getUserNotes,
    saveUserNote,
    deleteUserNote
};
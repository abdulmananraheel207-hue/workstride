import React from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

// Accept value and onChange as props
const FullPageEditor = ({ value, onChange }) => {

    // ⭐ FIX: DEFINE MODULES AND FORMATS INSIDE THE COMPONENT (OR AS STATIC CONSTS OUTSIDE) ⭐
    const modules = {
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'list': 'ordered' }, { 'list': 'bullet' }],
            [{ 'indent': '-1' }, { 'indent': '+1' }],
            [{ 'color': [] }, { 'background': [] }],
            ['link', 'image'],
            ['clean']
        ],
    };

    const formats = [
        'header', 'bold', 'italic', 'underline', 'strike',
        'list', 'bullet', 'indent', 'color', 'background',
        'link', 'image', 'clean'
    ];
    // END FIX

    // ... (rest of the styling remains the same) ...
    const containerHeight = '100%';
    const editorQuillHeight = 'calc(100% - 42px)';

    return (
        <div
            style={{
                height: containerHeight,
                width: '100%',
                position: 'relative',
                boxSizing: 'border-box',
                paddingBottom: '10px'
            }}
        >
            <ReactQuill
                theme="snow"
                value={value}
                onChange={onChange}
                // ⭐ This is where 'modules' was undefined ⭐
                modules={modules}
                formats={formats}
                placeholder="Start your document here..."
                style={{ height: editorQuillHeight }}
            />
        </div>
    );
};

export default FullPageEditor;
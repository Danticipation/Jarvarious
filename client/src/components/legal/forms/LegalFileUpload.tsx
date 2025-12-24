/**
 * LegalBot.ai - File Upload Component
 * Drag-and-drop file upload with preview and validation
 */

import React, { useCallback, useState } from 'react';
import { Upload, File, X, Check, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LegalButton } from '../ui/LegalButton';
import { formatFileSize } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

export interface UploadedFile {
  file: File;
  preview?: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress?: number;
  error?: string;
}

export interface LegalFileUploadProps {
  accept?: string;
  maxSize?: number; // in bytes
  maxFiles?: number;
  multiple?: boolean;
  onFilesSelected?: (files: File[]) => void;
  onUpload?: (files: File[]) => Promise<void>;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalFileUpload: React.FC<LegalFileUploadProps> = ({
  accept,
  maxSize = 10 * 1024 * 1024, // 10MB default
  maxFiles = 10,
  multiple = true,
  onFilesSelected,
  onUpload,
  className,
}) => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = useCallback(
    (fileList: FileList) => {
      const newFiles: UploadedFile[] = [];

      Array.from(fileList).forEach(file => {
        // Validate file size
        if (file.size > maxSize) {
          newFiles.push({
            file,
            status: 'error',
            error: `File size exceeds ${formatFileSize(maxSize)}`,
          });
          return;
        }

        // Create preview for images
        let preview: string | undefined;
        if (file.type.startsWith('image/')) {
          preview = URL.createObjectURL(file);
        }

        newFiles.push({
          file,
          preview,
          status: 'pending',
        });
      });

      const updatedFiles = multiple ? [...files, ...newFiles].slice(0, maxFiles) : newFiles.slice(0, 1);

      setFiles(updatedFiles);
      onFilesSelected?.(updatedFiles.map(f => f.file));
    },
    [files, maxSize, maxFiles, multiple, onFilesSelected]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFiles(e.target.files);
      }
    },
    [handleFiles]
  );

  const removeFile = useCallback((index: number) => {
    setFiles(prev => {
      const updated = [...prev];
      // Revoke object URL to prevent memory leak
      if (updated[index].preview) {
        URL.revokeObjectURL(updated[index].preview!);
      }
      updated.splice(index, 1);
      return updated;
    });
  }, []);

  const handleUpload = async () => {
    if (!onUpload || files.length === 0) return;

    const filesToUpload = files.filter(f => f.status === 'pending').map(f => f.file);

    if (filesToUpload.length === 0) return;

    // Update status to uploading
    setFiles(prev =>
      prev.map(f => (f.status === 'pending' ? { ...f, status: 'uploading' as const, progress: 0 } : f))
    );

    try {
      await onUpload(filesToUpload);

      // Update status to success
      setFiles(prev => prev.map(f => (f.status === 'uploading' ? { ...f, status: 'success' as const } : f)));
    } catch (error) {
      // Update status to error
      setFiles(prev =>
        prev.map(f =>
          f.status === 'uploading'
            ? { ...f, status: 'error' as const, error: error instanceof Error ? error.message : 'Upload failed' }
            : f
        )
      );
    }
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Drop zone */}
      <div
        className={cn(
          'relative border-2 border-dashed rounded-lg p-8 text-center transition-all',
          dragActive ? 'border-legal-primary bg-legal-primary/10' : 'border-legal-border hover:border-legal-primary',
          'cursor-pointer'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        <Upload className="w-12 h-12 mx-auto mb-4 text-legal-text-muted" />
        <p className="text-legal-text-primary font-semibold mb-2">
          {dragActive ? 'Drop files here' : 'Drag and drop files here'}
        </p>
        <p className="text-legal-text-muted text-sm mb-4">or click to browse</p>
        <p className="text-legal-text-muted text-xs">
          Max file size: {formatFileSize(maxSize)} • Max files: {maxFiles}
        </p>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((uploadedFile, index) => (
            <div
              key={index}
              className="legal-card p-4 flex items-center gap-4 border border-legal-border hover:border-legal-primary transition-colors"
            >
              {/* File icon or preview */}
              {uploadedFile.preview ? (
                <img src={uploadedFile.preview} alt="" className="w-12 h-12 object-cover rounded" />
              ) : (
                <div className="w-12 h-12 bg-legal-surface-elevated rounded flex items-center justify-center">
                  <File className="w-6 h-6 text-legal-text-muted" />
                </div>
              )}

              {/* File info */}
              <div className="flex-1 min-w-0">
                <p className="text-legal-text-primary font-medium truncate">{uploadedFile.file.name}</p>
                <p className="text-legal-text-muted text-sm">{formatFileSize(uploadedFile.file.size)}</p>
                {uploadedFile.error && (
                  <p className="text-legal-status-urgent text-xs mt-1">{uploadedFile.error}</p>
                )}
              </div>

              {/* Status icon */}
              {uploadedFile.status === 'success' && <Check className="w-5 h-5 text-legal-status-active" />}
              {uploadedFile.status === 'error' && <AlertCircle className="w-5 h-5 text-legal-status-urgent" />}
              {uploadedFile.status === 'uploading' && (
                <div className="w-5 h-5 border-2 border-legal-primary border-t-transparent rounded-full animate-spin" />
              )}

              {/* Remove button */}
              {uploadedFile.status !== 'uploading' && (
                <button
                  onClick={() => removeFile(index)}
                  className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
                >
                  <X className="w-4 h-4 text-legal-text-muted" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload button */}
      {files.length > 0 && files.some(f => f.status === 'pending') && onUpload && (
        <LegalButton variant="primary" onClick={handleUpload} fullWidth>
          Upload {files.filter(f => f.status === 'pending').length} file(s)
        </LegalButton>
      )}
    </div>
  );
};

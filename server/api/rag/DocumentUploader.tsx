import { useState } from "react";
import { Button } from "../../../client/src/components/ui/button";
import { Input } from "../../../client/src/components/ui/input";
import { Textarea } from "../../../client/src/components/ui/textarea";
import { Label } from "../../../client/src/components/ui/label";
import { Card, CardContent } from "../../../client/src/components/ui/card";
import { Upload, Mic, Globe, FileText, MicOff } from "lucide-react";

interface DocumentUploaderProps {
  onUploadComplete: (result: any) => void;
}

export function DocumentUploader({ onUploadComplete }: DocumentUploaderProps) {
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [activeTab, setActiveTab] = useState<'file' | 'url' | 'text' | 'speech'>('file');

  // File upload handler
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      // Get upload URL
      const uploadResponse = await fetch('/api/rag/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const { uploadURL } = await uploadResponse.json();

      // Upload file
      const uploadFileResponse = await fetch(uploadURL, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (!uploadFileResponse.ok) {
        throw new Error('Upload failed');
      }

      // Process the uploaded document
      const processResponse = await fetch('/api/rag/process-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: file.name,
          sourceType: 'upload',
          filePath: uploadURL,
          fileSize: file.size,
        }),
      });

      const result = await processResponse.json();
      onUploadComplete(result);
      
      // Reset input
      event.target.value = '';
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setLoading(false);
    }
  };

  // URL processing handler
  const handleUrlSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const url = formData.get('url') as string;
    const title = formData.get('urlTitle') as string;

    if (!url) return;

    setLoading(true);
    try {
      const response = await fetch('/api/rag/process-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title || url,
          sourceUrl: url,
          sourceType: 'url',
        }),
      });

      const result = await response.json();
      onUploadComplete(result);
      
      // Reset form
      event.currentTarget.reset();
    } catch (error) {
      console.error('Error processing URL:', error);
    } finally {
      setLoading(false);
    }
  };

  // Text input handler
  const handleTextSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const content = formData.get('content') as string;
    const title = formData.get('textTitle') as string;

    if (!content) return;

    setLoading(true);
    try {
      const response = await fetch('/api/rag/process-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title || 'Manual Text Entry',
          content,
          sourceType: 'text',
        }),
      });

      const result = await response.json();
      onUploadComplete(result);
      
      // Reset form
      event.currentTarget.reset();
    } catch (error) {
      console.error('Error processing text:', error);
    } finally {
      setLoading(false);
    }
  };

  // Speech recording handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          setAudioChunks(prev => [...prev, event.data]);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        await processSpeechToText(audioBlob);
        setAudioChunks([]);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  const processSpeechToText = async (audioBlob: Blob) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.wav');

      const response = await fetch('/api/rag/speech-to-text', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      if (result.text) {
        // Process the transcribed text
        const processResponse = await fetch('/api/rag/process-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: 'Voice Recording',
            content: result.text,
            sourceType: 'speech',
          }),
        });

        const processResult = await processResponse.json();
        onUploadComplete(processResult);
      }
    } catch (error) {
      console.error('Error processing speech:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardContent className="p-6">
        <div className="w-full">
          {/* Custom Tab Navigation */}
          <div className="grid w-full grid-cols-4 bg-slate-700 rounded-lg p-1 mb-6">
            <button
              onClick={() => {
                setActiveTab('file');
                // Trigger file picker when clicking File tab
                const fileInput = document.getElementById('file-upload') as HTMLInputElement;
                if (fileInput) {
                  fileInput.click();
                }
              }}
              className={`flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'file' 
                  ? 'bg-[#0d82da] text-white' 
                  : 'text-gray-300 hover:text-white hover:bg-slate-600'
              }`}
            >
              <Upload className="w-4 h-4 mr-2" />
              File
            </button>
            <button
              onClick={() => setActiveTab('url')}
              className={`flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'url' 
                  ? 'bg-[#0d82da] text-white' 
                  : 'text-gray-300 hover:text-white hover:bg-slate-600'
              }`}
            >
              <Globe className="w-4 h-4 mr-2" />
              URL
            </button>
            <button
              onClick={() => setActiveTab('text')}
              className={`flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'text' 
                  ? 'bg-[#0d82da] text-white' 
                  : 'text-gray-300 hover:text-white hover:bg-slate-600'
              }`}
            >
              <FileText className="w-4 h-4 mr-2" />
              Text
            </button>
            <button
              onClick={() => setActiveTab('speech')}
              className={`flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'speech' 
                  ? 'bg-[#0d82da] text-white' 
                  : 'text-gray-300 hover:text-white hover:bg-slate-600'
              }`}
            >
              <Mic className="w-4 h-4 mr-2" />
              Voice
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'file' && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="file-upload" className="text-white">Upload Document</Label>
                {/* Hidden file input that gets triggered by the File tab button */}
                <input
                  id="file-upload"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.md"
                  onChange={handleFileUpload}
                  disabled={loading}
                  className="hidden"
                />
                <div className="mt-2 p-8 border-2 border-dashed border-slate-600 rounded-lg text-center bg-slate-700/50">
                  <Upload className="w-12 h-12 mx-auto mb-4 text-[#0d82da]" />
                  <p className="text-white mb-2">Click the File tab above to select a document</p>
                  <p className="text-sm text-gray-400">
                    Supports PDF, DOC, DOCX, TXT, and Markdown files
                  </p>
                  {loading && (
                    <div className="mt-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#0d82da] mx-auto"></div>
                      <p className="text-sm text-gray-400 mt-2">Uploading...</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'url' && (
            <div className="space-y-4">
              <form onSubmit={handleUrlSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="url" className="text-white">Website URL</Label>
                  <Input
                    id="url"
                    name="url"
                    type="url"
                    placeholder="https://example.com"
                    required
                    disabled={loading}
                    className="mt-2 bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <div>
                  <Label htmlFor="urlTitle" className="text-white">Title (optional)</Label>
                  <Input
                    id="urlTitle"
                    name="urlTitle"
                    placeholder="Document title"
                    disabled={loading}
                    className="mt-2 bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-[#0d82da] hover:bg-[#66ccff]"
                >
                  {loading ? 'Processing...' : 'Process URL'}
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'text' && (
            <div className="space-y-4">
              <form onSubmit={handleTextSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="textTitle" className="text-white">Title</Label>
                  <Input
                    id="textTitle"
                    name="textTitle"
                    placeholder="Document title"
                    required
                    disabled={loading}
                    className="mt-2 bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <div>
                  <Label htmlFor="content" className="text-white">Content</Label>
                  <Textarea
                    id="content"
                    name="content"
                    placeholder="Paste your text content here..."
                    required
                    disabled={loading}
                    rows={6}
                    className="mt-2 bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-[#0d82da] hover:bg-[#66ccff]"
                >
                  {loading ? 'Processing...' : 'Add Text'}
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'speech' && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="mb-4">
                  <Label className="text-white">Voice Recording</Label>
                  <p className="text-sm text-gray-400 mt-1">
                    Click to start recording, speak your content, then click stop
                  </p>
                </div>
                
                {!isRecording ? (
                  <Button
                    onClick={startRecording}
                    disabled={loading}
                    className="bg-[#0d82da] hover:bg-[#66ccff] px-8 py-4"
                  >
                    <Mic className="w-5 h-5 mr-2" />
                    Start Recording
                  </Button>
                ) : (
                  <Button
                    onClick={stopRecording}
                    className="bg-red-600 hover:bg-red-700 px-8 py-4"
                  >
                    <MicOff className="w-5 h-5 mr-2" />
                    Stop Recording
                  </Button>
                )}
                
                {isRecording && (
                  <div className="mt-4 flex items-center justify-center">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse mr-2"></div>
                    <span className="text-white">Recording...</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        
        {loading && (
          <div className="mt-4 text-center">
            <div className="inline-flex items-center">
              <div className="w-4 h-4 border-2 border-[#0d82da] border-t-transparent rounded-full animate-spin mr-2"></div>
              <span className="text-gray-300">Processing...</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
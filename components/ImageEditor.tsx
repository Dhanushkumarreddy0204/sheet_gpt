import { useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { Download, Scissors, Undo2 } from 'lucide-react';
import { getCroppedImg } from '../utils/canvasUtils';

interface Props {
  imageData: string;
  onSave: (newImageData: string) => void;
}

export default function ImageEditor({ imageData, onSave }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pixels, setPixels] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function reset() {
    setZoom(1);
    setRotation(0);
    setCrop({ x: 0, y: 0 });
  }

  async function cropImage(download: boolean) {
    if (!pixels) return;
    setBusy(true);
    setError('');
    try {
      const result = await getCroppedImg(imageData, pixels, rotation);
      if (!result) throw new Error('Unable to crop the image.');
      if (download) {
        const link = document.createElement('a');
        link.href = result;
        link.download = 'edited-image.jpg';
        link.click();
      } else {
        onSave(result);
        reset();
      }
    } catch {
      setError('The image could not be cropped.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="image-editor">
      <div className="crop-stage">
        <Cropper image={imageData} crop={crop} rotation={rotation} zoom={zoom}
          aspect={4 / 3} onCropChange={setCrop} onRotationChange={setRotation} onZoomChange={setZoom}
          onCropComplete={(_, area) => setPixels(area)} />
      </div>
      <div className="crop-controls">
        {error && <p className="workspace-error" role="alert">{error}</p>}
        <div className="crop-sliders">
          <label>Zoom · {zoom.toFixed(1)}×<input type="range" value={zoom} min={1} max={3} step={0.1}
            onChange={(event) => setZoom(Number(event.target.value))} /></label>
          <label>Rotation · {rotation}°<input type="range" value={rotation} min={0} max={360}
            onChange={(event) => setRotation(Number(event.target.value))} /></label>
        </div>
        <div className="toolbar-actions">
          <button className="button secondary" disabled={busy} onClick={reset}><Undo2 size={16} /> Reset</button>
          <button className="button secondary" disabled={busy || !pixels} onClick={() => void cropImage(true)}><Download size={16} /> Download crop</button>
          <button className="button primary" disabled={busy || !pixels} onClick={() => void cropImage(false)}><Scissors size={16} /> Apply crop</button>
        </div>
      </div>
    </div>
  );
}

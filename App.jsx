import React, { useEffect, useState, useRef } from "react";

export default function GalleryApp() {
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchPhotos();
  }, []);

  async function fetchPhotos() {
    try {
      const res = await fetch("/api/photos");
      if (!res.ok) throw new Error("Failed to fetch photos");
      const data = await res.json();
      setPhotos(
        data
          .map((p) => ({
            ...p,
            url: `http://localhost:4000/uploads/${p.filename}`,
            createdAt: p.createdAt || Date.now(),
          }))
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      );
    } catch (err) {
      console.error(err);
      setError("Could not load photos.");
    }
  }

  function onFileChange(e) {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) return setError("Please choose a file first.");

    setUploading(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("photo", file);

      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error("Upload failed");

      const uploaded = await res.json();
      setPhotos((p) => [
        {
          ...uploaded,
          url: `http://localhost:4000/uploads/${uploaded.filename}`,
          createdAt: uploaded.createdAt || Date.now(),
        },
        ...p,
      ]);
      setFile(null);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      console.error(err);
      setError(err.message || "Upload error");
    } finally {
      setUploading(false);
    }
  }

  async function handleLike(photoId) {
    try {
      setPhotos((list) =>
        list.map((p) =>
          p.id === photoId ? { ...p, likes: (p.likes || 0) + 1, liked: true } : p
        )
      );
      await fetch(`/api/photos/${photoId}/like`, { method: "POST" });
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-6">
      <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">
        📸 Community Photo Gallery
      </h1>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="mb-8 flex flex-col sm:flex-row items-center justify-center gap-4 bg-white shadow rounded-xl p-6 w-full max-w-2xl"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={onFileChange}
          className="hidden"
          id="photo-input"
        />

        <label
          htmlFor="photo-input"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg cursor-pointer shadow hover:bg-blue-700 transition"
        >
          Choose Photo
        </label>

        <button
          type="submit"
          disabled={uploading || !file}
          className={`px-4 py-2 rounded-lg shadow ${
            uploading || !file
              ? "bg-gray-300 text-gray-600 cursor-not-allowed"
              : "bg-green-600 text-white hover:bg-green-700 transition"
          }`}
        >
          {uploading ? "Uploading..." : "Upload"}
        </button>

        {preview && (
          <div className="flex items-center gap-3 mt-4 sm:mt-0">
            <img
              src={preview}
              alt="preview"
              className="w-20 h-20 object-cover rounded-lg shadow"
            />
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPreview(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="text-sm text-red-600 hover:underline"
            >
              Remove
            </button>
          </div>
        )}
      </form>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      {/* Photo Grid */}
      <section className="w-full flex flex-col items-center">
        {photos.length === 0 ? (
          <p className="text-center text-gray-500">
            No photos yet — be the first to upload!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 justify-items-center">
            {photos.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden flex flex-col items-center w-72"
              >
                <img
                  src={p.url}
                  alt="uploaded"
                  className="w-full h-56 object-cover"
                />
                <div className="p-4 flex flex-col gap-2 items-center w-full">
                  <div className="flex items-center justify-between w-full">
                    <span className="font-medium text-gray-800">{p.uploader || 'Anonymous'}</span>
                    <button
                      onClick={() => handleLike(p.id)}
                      disabled={p.liked}
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        p.liked
                          ? "bg-gray-200 text-gray-500"
                          : "bg-pink-100 hover:bg-pink-200 text-pink-600"
                      }`}
                    >
                      ❤️ {p.likes || 0}
                    </button>
                  </div>
                  <div className="text-xs text-gray-400 text-center">{new Date(p.createdAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

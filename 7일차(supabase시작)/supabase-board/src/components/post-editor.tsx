"use client";

import type { JSONContent } from "@tiptap/core";
import Document from "@tiptap/extension-document";
import Image from "@tiptap/extension-image";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { Dropcursor, Gapcursor, Placeholder, UndoRedo } from "@tiptap/extensions";
import type { Node as PMNode } from "@tiptap/pm/model";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState } from "react";
import { imageLine, isBlobPublicUrl, parseImageLine } from "@/lib/post-content";
import {
  CONTENT_MAX,
  FILE_MAX_BYTES,
  FILE_MAX_COUNT,
  IMAGE_MAX_BYTES,
  IMAGE_TYPES,
  UPLOAD_PREFIX,
  formatBytes,
  isAllowedImageType,
  type AttachmentInput,
} from "@/lib/upload-rules";
import formStyles from "./form.module.css";
import styles from "./post-editor.module.css";

type Props = {
  initialContent?: string;
  initialAttachments?: AttachmentInput[];
  /** 업로드가 진행 중인지 폼에 알려 줍니다. (진행 중에는 저장 버튼을 막습니다) */
  onBusyChange?: (busy: boolean) => void;
};

type AttachmentItem = AttachmentInput & {
  key: string;
  status: "uploading" | "done";
  progress: number;
  abort?: AbortController;
};

type ImageItem = { pos: number; src: string; alt: string; uploading: boolean };

const MULTIPART_THRESHOLD = 8 * 1024 * 1024;

/**
 * 업로드 중인 이미지를 표시하는 `uploading` 속성을 더한 이미지 노드입니다.
 * 붙여넣은 HTML에서는 Vercel Blob 공개 주소 이미지만 이미지로 받아들입니다.
 */
const BoardImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      uploading: {
        default: false,
        parseHTML: () => false,
        renderHTML: (attributes) => (attributes.uploading ? { "data-uploading": "true" } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'img[src*=".public.blob.vercel-storage.com/"]' }];
  },
});

/** 저장된 텍스트 본문을 에디터 문서로 바꿉니다. */
function textToDoc(text: string): JSONContent {
  const lines = text ? text.split("\n") : [""];
  return {
    type: "doc",
    content: lines.map((line) => {
      const image = parseImageLine(line);
      if (image) return { type: "image", attrs: { src: image.src, alt: image.alt } };
      return line ? { type: "paragraph", content: [{ type: "text", text: line }] } : { type: "paragraph" };
    }),
  };
}

/** 에디터 문서를 저장용 텍스트로 바꿉니다. (문단은 한 줄, 이미지는 `![설명](주소)` 한 줄) */
function docToText(doc: PMNode) {
  const lines: string[] = [];
  doc.forEach((node) => {
    if (node.type.name === "image") {
      const src = String(node.attrs.src ?? "");
      // 업로드가 끝나지 않은 미리보기(blob: 주소)나 외부 이미지는 저장하지 않습니다.
      if (isBlobPublicUrl(src)) lines.push(imageLine(src, String(node.attrs.alt ?? "")));
    } else {
      lines.push(node.textContent);
    }
  });
  return lines.join("\n").replace(/^\n+|\n+$/g, "");
}

function collectImages(doc: PMNode): ImageItem[] {
  const images: ImageItem[] = [];
  doc.forEach((node, offset) => {
    if (node.type.name === "image") {
      images.push({
        pos: offset,
        src: String(node.attrs.src ?? ""),
        alt: String(node.attrs.alt ?? ""),
        uploading: Boolean(node.attrs.uploading),
      });
    }
  });
  return images;
}

/** 파일 이름을 Blob 경로에 쓰기 안전한 영문·숫자 이름으로 바꿉니다. (원래 이름은 따로 저장합니다) */
function safeFileName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10) : "";
  return `${base || "file"}${ext ? `.${ext}` : ""}`;
}

function baseName(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

function uploadToBlob(
  file: File,
  kind: "image" | "file",
  options: { abortSignal?: AbortSignal; onProgress?: (percentage: number) => void } = {},
) {
  const folder = kind === "image" ? "images" : "files";
  return upload(`${UPLOAD_PREFIX}${folder}/${safeFileName(file.name)}`, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
    clientPayload: kind,
    contentType: file.type || undefined,
    multipart: file.size > MULTIPART_THRESHOLD,
    abortSignal: options.abortSignal,
    onUploadProgress: ({ percentage }) => options.onProgress?.(percentage),
  });
}

function errorMessage(error: unknown) {
  if (error instanceof Error && error.name === "AbortError") return null;
  const message = error instanceof Error ? error.message : "";
  if (message.includes("로그인")) return "로그인이 필요합니다. 다시 로그인한 뒤 올려 주세요.";
  return "업로드하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}

/** 이미지가 바로 보이는 본문 에디터와 첨부파일 목록입니다. */
export function PostEditor({ initialContent = "", initialAttachments = [], onBusyChange }: Props) {
  const [content, setContent] = useState(initialContent);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [attachments, setAttachments] = useState<AttachmentItem[]>(() =>
    initialAttachments.map((a) => ({ ...a, key: a.url, status: "done", progress: 100 })),
  );
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [pendingImages, setPendingImages] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  // 에디터 이벤트(끌어다 놓기·붙여넣기)에서 항상 최신 함수를 부르기 위한 자리입니다.
  const addFilesRef = useRef<(files: File[], pos?: number) => void>(() => {});

  const editor = useEditor({
    // 서버에서 미리 그리지 않고 브라우저에서만 에디터를 만듭니다.
    immediatelyRender: false,
    extensions: [
      Document,
      Paragraph,
      Text,
      BoardImage,
      UndoRedo,
      Dropcursor.configure({ width: 3 }),
      Gapcursor,
      Placeholder.configure({
        placeholder: "내용을 입력하세요. 이미지는 끌어다 놓거나 붙여넣을 수 있어요.",
      }),
    ],
    content: textToDoc(initialContent),
    editorProps: {
      attributes: { class: styles.prose, "aria-label": "내용", role: "textbox", "aria-multiline": "true" },
      handleDrop(view, event, _slice, moved) {
        // 에디터 안에서 이미지를 끌어 옮기는 경우는 에디터가 알아서 처리합니다.
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files ?? []);
        if (files.length === 0) return false;
        event.preventDefault();
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        addFilesRef.current(files, coords?.pos);
        return true;
      },
      handlePaste(_view, event) {
        const files = Array.from(event.clipboardData?.files ?? []);
        if (files.length === 0) return false;
        addFilesRef.current(files);
        return true;
      },
    },
    onCreate: ({ editor }) => setImages(collectImages(editor.state.doc)),
    onUpdate: ({ editor }) => {
      setContent(docToText(editor.state.doc));
      setImages(collectImages(editor.state.doc));
    },
  });

  const uploadingFiles = attachments.filter((a) => a.status === "uploading").length;
  const busy = pendingImages > 0 || uploadingFiles > 0;
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  function rememberUpload(url: string) {
    setUploaded((list) => [...list, url]);
  }

  function insertImages(ed: Editor, files: File[], pos?: number) {
    const nodes = files.map((file) => {
      const preview = URL.createObjectURL(file);
      return { file, preview };
    });
    const at = pos ?? ed.state.selection.to;
    ed.chain()
      .focus()
      .insertContentAt(
        at,
        nodes.map(({ file, preview }) => ({
          type: "image",
          attrs: { src: preview, alt: baseName(file.name), uploading: true },
        })),
      )
      .run();

    setPendingImages((n) => n + nodes.length);
    for (const { file, preview } of nodes) {
      uploadToBlob(file, "image")
        .then((blob) => {
          rememberUpload(blob.url);
          replaceImageSrc(ed, preview, blob.url);
        })
        .catch((error) => {
          removeImageBySrc(ed, preview);
          setMessage(errorMessage(error) ?? null);
        })
        .finally(() => {
          setPendingImages((n) => n - 1);
          // 실제 주소의 이미지가 뜰 시간을 준 뒤 미리보기용 메모리를 정리합니다.
          setTimeout(() => URL.revokeObjectURL(preview), 30_000);
        });
    }
  }

  function addAttachmentFiles(files: File[]) {
    let room = FILE_MAX_COUNT - attachments.length;
    for (const file of files) {
      if (room <= 0) {
        setMessage(`첨부파일은 ${FILE_MAX_COUNT}개까지 올릴 수 있습니다.`);
        break;
      }
      if (file.size > FILE_MAX_BYTES) {
        setMessage(`${file.name}: 첨부파일은 ${formatBytes(FILE_MAX_BYTES)} 이하만 올릴 수 있습니다.`);
        continue;
      }
      room -= 1;
      const key = `${Date.now()}-${Math.random()}`;
      const abort = new AbortController();
      setAttachments((list) => [
        ...list,
        {
          key,
          url: "",
          pathname: "",
          name: file.name,
          contentType: file.type || "application/octet-stream",
          size: file.size,
          status: "uploading",
          progress: 0,
          abort,
        },
      ]);
      uploadToBlob(file, "file", {
        abortSignal: abort.signal,
        onProgress: (progress) =>
          setAttachments((list) => list.map((a) => (a.key === key ? { ...a, progress } : a))),
      })
        .then((blob) => {
          rememberUpload(blob.url);
          setAttachments((list) =>
            list.map((a) =>
              a.key === key
                ? { ...a, url: blob.url, pathname: blob.pathname, status: "done", progress: 100, abort: undefined }
                : a,
            ),
          );
        })
        .catch((error) => {
          setAttachments((list) => list.filter((a) => a.key !== key));
          const text = errorMessage(error);
          if (text) setMessage(`${file.name}: ${text}`);
        });
    }
  }

  /** 이미지(허용 형식)는 본문에, 나머지는 첨부파일로 올립니다. */
  function addFiles(files: File[], pos?: number) {
    if (!editor) return;
    setMessage(null);
    const imageFiles: File[] = [];
    const otherFiles: File[] = [];
    for (const file of files) {
      if (isAllowedImageType(file.type)) {
        if (file.size > IMAGE_MAX_BYTES) {
          setMessage(`${file.name}: 이미지는 ${formatBytes(IMAGE_MAX_BYTES)} 이하만 넣을 수 있습니다.`);
        } else {
          imageFiles.push(file);
        }
      } else {
        otherFiles.push(file);
      }
    }
    if (imageFiles.length) insertImages(editor, imageFiles, pos);
    if (otherFiles.length) addAttachmentFiles(otherFiles);
  }

  useEffect(() => {
    addFilesRef.current = addFiles;
  });

  function removeAttachment(key: string) {
    setAttachments((list) => {
      list.find((a) => a.key === key)?.abort?.abort();
      return list.filter((a) => a.key !== key);
    });
  }

  const doneAttachments: AttachmentInput[] = attachments
    .filter((a) => a.status === "done")
    .map(({ url, pathname, name, contentType, size }) => ({ url, pathname, name, contentType, size }));

  return (
    <div className={styles.wrapper}>
      <div className={formStyles.field}>
        <span id="post-content-label">내용</span>
        <div className={styles.toolbar}>
          <button type="button" className={styles.toolButton} onClick={() => imageInput.current?.click()}>
            🖼 이미지 넣기
          </button>
          <button type="button" className={styles.toolButton} onClick={() => fileInput.current?.click()}>
            📎 파일 첨부
          </button>
          <span className={styles.counter}>{`${content.length.toLocaleString()} / ${CONTENT_MAX.toLocaleString()}자`}</span>
        </div>
        <div className={styles.editorBox} aria-labelledby="post-content-label">
          <EditorContent editor={editor} />
        </div>
        <p className={formStyles.hint}>
          {`이미지(JPG·PNG·GIF·WEBP·AVIF, ${formatBytes(IMAGE_MAX_BYTES)} 이하)는 본문에 바로 보이고, 끌어서 위치를 옮길 수 있어요. 다른 파일을 끌어다 놓으면 첨부파일로 올라갑니다.`}
        </p>
      </div>

      <input
        ref={imageInput}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={(event) => {
          addFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          addAttachmentFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />

      {message && (
        <p className={formStyles.error} role="alert">
          {message}
        </p>
      )}

      {images.length > 0 && editor && (
        <section className={styles.panel} aria-label="본문 이미지 순서">
          <h2 className={styles.panelTitle}>본문 이미지 순서</h2>
          <ol className={styles.imageList}>
            {images.map((image, index) => (
              <li key={`${image.pos}-${image.src}`} className={styles.imageRow}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={styles.imageThumb}
                  src={image.src}
                  alt=""
                  data-uploading={image.uploading || undefined}
                />
                <span className={styles.imageName}>
                  {`${index + 1}. ${image.alt || "이미지"}`}
                  {image.uploading && <span className={styles.uploading}> 업로드 중…</span>}
                </span>
                <span className={styles.rowButtons}>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label={`${index + 1}번 이미지를 위로`}
                    disabled={index === 0}
                    onClick={() => moveImage(editor, images, index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label={`${index + 1}번 이미지를 아래로`}
                    disabled={index === images.length - 1}
                    onClick={() => moveImage(editor, images, index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label={`${index + 1}번 이미지 빼기`}
                    onClick={() => removeImageAt(editor, image.pos)}
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className={styles.panel} aria-label="첨부파일">
        <h2 className={styles.panelTitle}>
          {`첨부파일 ${attachments.length} / ${FILE_MAX_COUNT}개`}
          <span className={styles.panelHint}>{` (파일당 ${formatBytes(FILE_MAX_BYTES)} 이하)`}</span>
        </h2>
        {attachments.length === 0 ? (
          <p className={formStyles.hint}>첨부한 파일이 없습니다.</p>
        ) : (
          <ul className={styles.fileList}>
            {attachments.map((file) => (
              <li key={file.key} className={styles.fileRow}>
                <span className={styles.fileName}>{file.name}</span>
                <span className={styles.fileMeta}>
                  {file.status === "uploading"
                    ? `업로드 중 ${Math.round(file.progress)}%`
                    : formatBytes(file.size)}
                </span>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`${file.name} 첨부 취소`}
                  onClick={() => removeAttachment(file.key)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <input type="hidden" name="content" value={content} />
      <input type="hidden" name="attachments" value={JSON.stringify(doneAttachments)} />
      <input type="hidden" name="uploaded" value={JSON.stringify(uploaded)} />
    </div>
  );
}

/** 미리보기 주소로 들어간 이미지를 실제 Blob 주소로 바꿉니다. (되돌리기 기록에는 남기지 않습니다) */
function replaceImageSrc(editor: Editor, preview: string, url: string) {
  if (editor.isDestroyed) return;
  const { state } = editor;
  const tr = state.tr;
  state.doc.descendants((node, pos) => {
    if (node.type.name === "image" && node.attrs.src === preview) {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: url, uploading: false });
    }
  });
  if (tr.docChanged) editor.view.dispatch(tr.setMeta("addToHistory", false));
}

function removeImageBySrc(editor: Editor, src: string) {
  if (editor.isDestroyed) return;
  const { state } = editor;
  const tr = state.tr;
  const positions: { pos: number; size: number }[] = [];
  state.doc.descendants((node, pos) => {
    if (node.type.name === "image" && node.attrs.src === src) positions.push({ pos, size: node.nodeSize });
  });
  // 뒤에서부터 지워야 앞쪽 위치가 바뀌지 않습니다.
  for (const { pos, size } of positions.reverse()) tr.delete(pos, pos + size);
  if (tr.docChanged) editor.view.dispatch(tr.setMeta("addToHistory", false));
}

function removeImageAt(editor: Editor, pos: number) {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "image") return;
  editor.view.dispatch(editor.state.tr.delete(pos, pos + node.nodeSize));
}

/** index번째 이미지를 앞(-1)이나 뒤(+1) 이미지와 자리를 바꿉니다. 사이의 글은 그대로 둡니다. */
function moveImage(editor: Editor, images: ImageItem[], index: number, direction: -1 | 1) {
  const target = images[index + direction];
  const current = images[index];
  if (!target || !current) return;
  const { doc } = editor.state;
  const node = doc.nodeAt(current.pos);
  const other = doc.nodeAt(target.pos);
  if (!node || !other) return;

  const tr = editor.state.tr;
  if (direction === -1) {
    // 앞 이미지 자리에 끼워 넣은 뒤, 원래 자리(위치가 node 크기만큼 밀림)를 지웁니다.
    tr.insert(target.pos, node);
    tr.delete(current.pos + node.nodeSize, current.pos + node.nodeSize * 2);
  } else {
    // 뒤 이미지 바로 다음에 넣고(앞쪽 위치는 그대로), 원래 자리를 지웁니다.
    tr.insert(target.pos + other.nodeSize, node);
    tr.delete(current.pos, current.pos + node.nodeSize);
  }
  editor.view.dispatch(tr);
}

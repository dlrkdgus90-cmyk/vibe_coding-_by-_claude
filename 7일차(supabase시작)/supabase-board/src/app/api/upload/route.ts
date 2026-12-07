import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentMember } from "@/lib/auth";
import {
  FILE_MAX_BYTES,
  IMAGE_MAX_BYTES,
  IMAGE_TYPES,
  UPLOAD_PREFIX,
} from "@/lib/upload-rules";

/**
 * 브라우저가 Vercel Blob에 파일을 직접 올릴 수 있도록 짧게 쓰는 업로드 토큰을 발급합니다.
 * 파일 내용은 이 서버를 거치지 않으므로, 큰 파일도 서버 요청 크기 제한에 걸리지 않습니다.
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        // 로그인한 회원에게만 토큰을 줍니다.
        const member = await getCurrentMember();
        if (!member) throw new Error("로그인한 회원만 파일을 올릴 수 있습니다.");
        if (!pathname.startsWith(UPLOAD_PREFIX)) throw new Error("허용되지 않은 업로드 경로입니다.");

        // 같은 이름의 파일이 덮어써지지 않게 이름 뒤에 임의의 글자를 붙입니다.
        if (clientPayload === "image") {
          return {
            allowedContentTypes: [...IMAGE_TYPES],
            maximumSizeInBytes: IMAGE_MAX_BYTES,
            addRandomSuffix: true,
          };
        }
        return { maximumSizeInBytes: FILE_MAX_BYTES, addRandomSuffix: true };
      },
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "업로드를 준비하지 못했습니다.";
    return Response.json({ error: message }, { status: 400 });
  }
}

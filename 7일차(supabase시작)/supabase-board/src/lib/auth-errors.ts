import "server-only";

/** Supabase 인증 오류 코드를 사용자가 이해할 수 있는 한국어 문장으로 바꿉니다. */
export function authErrorMessage(code: string | undefined) {
  switch (code) {
    case "invalid_credentials":
      return "이메일 또는 비밀번호가 올바르지 않습니다.";
    case "email_not_confirmed":
      return "이메일 인증이 아직 끝나지 않았습니다. 받은 메일의 링크를 먼저 눌러 주세요.";
    case "user_already_exists":
    case "email_exists":
      return "이미 가입된 이메일입니다. 로그인해 주세요.";
    case "weak_password":
      return "비밀번호가 너무 약합니다. 더 길고 복잡하게 정해 주세요.";
    case "email_address_invalid":
      return "사용할 수 없는 이메일 주소입니다.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    case "signup_disabled":
      return "지금은 회원가입을 받지 않고 있습니다.";
    default:
      return "처리 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.";
  }
}

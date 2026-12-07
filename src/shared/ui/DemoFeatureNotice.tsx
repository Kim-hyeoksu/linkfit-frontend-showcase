import Link from "next/link";
import { SERVICE_LINKS } from "@/shared/config/serviceLinks";

export function DemoFeatureNotice({ title }: { title: string }) {
  return <section><h1>{title}</h1><p className="intro">이 화면은 공개 예제 범위 밖입니다. 원본 내비게이션·이동 경로를 유지하기 위한 안내 화면입니다.</p><div className="toolbar"><Link href="/community">커뮤니티로 돌아가기</Link><a href={SERVICE_LINKS.web} target="_blank" rel="noopener noreferrer">운영 서비스에서 이용하기</a></div></section>;
}

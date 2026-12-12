// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import Index from "./Index";
import Features from "./Features";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  authenticated: true,
  native: false,
  navigate: vi.fn(),
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: state.authenticated }),
}));
vi.mock("@/Shuffle-Core/api", () => ({
  isCapacitorNative: () => state.native,
}));
vi.mock("@/lib/router-compat", () => ({
  Navigate: (props: { to: string }) => {
    state.navigate(props.to);
    return null;
  },
}));
vi.mock("@/hooks/usePageMeta", () => ({ usePageMeta: () => {} }));
vi.mock("@/components/landing/LandingNavbar", () => ({
  LandingNavbar: () => null,
}));
vi.mock("@/components/landing/HeroSection", () => ({
  HeroSection: () => null,
}));
vi.mock("@/components/landing/FeaturesSection", () => ({
  FeaturesSection: () => null,
}));
vi.mock("@/components/landing/CTASection", () => ({ CTASection: () => null }));
vi.mock("@/components/landing/Footer", () => ({ Footer: () => null }));
vi.mock("@/components/mobile/MobileAuthGateway", () => ({
  MobileAuthGateway: () => null,
}));

let root: Root | undefined;
let container: HTMLDivElement | undefined;

async function openPage(page: React.ReactNode) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root?.render(page));
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  state.navigate.mockClear();
  state.authenticated = true;
  state.native = false;
});

describe("public pages", () => {
  it("does not redirect signed-in browser users from / to incidents", async () => {
    await openPage(<Index />);
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it("does not redirect signed-in browser users from /features to incidents", async () => {
    await openPage(<Features />);
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it("preserves the native signed-in homepage destination", async () => {
    state.native = true;
    await openPage(<Index />);
    expect(state.navigate).toHaveBeenCalledWith("/incidents");
  });
});

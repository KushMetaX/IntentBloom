import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.location.hash = "#/practice";
});

describe("App", () => {
  it("requires a movement, then saves a rated session", async () => {
    const user = userEvent.setup();
    render(<App />);

    const start = screen.getByRole("button", { name: "Start 10-minute session" });
    expect(start).toHaveAttribute("aria-disabled", "true");
    await user.click(start);
    expect(screen.getByText("Choose a movement first.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Wrist extension" }));
    await user.click(screen.getByRole("button", { name: "Start 10-minute session" }));

    expect(screen.getByRole("heading", { name: "Wrist extension" })).toBeInTheDocument();
    expect(screen.getByText(/left in the session/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Log how this feels" }));

    expect(screen.getByRole("heading", { name: "How is it feeling?" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Sensation 6" }));
    await user.click(screen.getByRole("radio", { name: "Fatigue 3" }));
    await user.click(screen.getByRole("radio", { name: "Stiffness 2" }));
    await user.click(screen.getByRole("radio", { name: "Confidence 7" }));
    await user.type(screen.getByLabelText("Note"), "Easy to picture");
    await user.click(screen.getByRole("button", { name: "Save session" }));

    expect(screen.getByRole("heading", { name: "Progress" })).toBeInTheDocument();
    expect(screen.getByText("Saved on this device.")).toBeInTheDocument();
    expect(screen.getByText("1 day streak")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Wrist extension" })).toBeInTheDocument();
    expect(screen.getByText(/Sensation 6/)).toBeInTheDocument();
    expect(screen.getByText(/Easy to picture/)).toBeInTheDocument();
    expect(localStorage.getItem("intentbloom.sessions.v1")).toContain("Wrist extension");
  });

  it("returns to a paused timer without saving", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Ankle dorsiflexion" }));
    await user.click(screen.getByRole("button", { name: "Start 10-minute session" }));
    await user.click(screen.getByRole("button", { name: "Log how this feels" }));
    await user.click(screen.getByRole("button", { name: "Return to practice" }));
    expect(screen.getByRole("heading", { name: "Ankle dorsiflexion" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("switches to high contrast from settings", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("link", { name: "Settings" }));
    await user.click(screen.getByRole("button", { name: "High contrast" }));
    expect(document.documentElement.dataset.theme).toBe("contrast");
    expect(document.documentElement.dataset.text).toBe("standard");
    await user.click(screen.getByRole("button", { name: "Extra large" }));
    expect(document.documentElement.dataset.text).toBe("extra");
  });
});

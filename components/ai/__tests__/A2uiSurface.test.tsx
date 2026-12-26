import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { A2uiSurface, reduceMessages } from "../A2uiSurface";

const messages = [
  {
    version: "1.0",
    createSurface: {
      surfaceId: "s1",
      catalogId: "x",
      dataModel: { form: { odometer: "", warranty: false } },
      components: [
        { id: "root", component: "Column", children: ["f_odometer", "f_warranty", "evil", "submit"] },
        { id: "f_odometer", component: "TextField", label: "Odometer", value: { "@path": "/form/odometer" }, variant: "number" },
        { id: "f_warranty", component: "CheckBox", label: "Under warranty", value: { "@path": "/form/warranty" } },
        { id: "evil", component: "IFrame", src: "https://evil.example" },
        { id: "submit_label", component: "Text", text: "Save" },
        {
          id: "submit",
          component: "Button",
          child: "submit_label",
          action: {
            event: {
              name: "submit_form",
              required: ["odometer"],
              context: { odometer: { "@path": "/form/odometer" }, warranty: { "@path": "/form/warranty" } },
            },
          },
        },
      ],
    },
  },
];

describe("A2UI renderer", () => {
  it("applies updateDataModel and deleteSurface", () => {
    const state = reduceMessages(
      [...messages, { version: "1.0", updateDataModel: { surfaceId: "s1", path: "/form/odometer", value: "42" } }],
      "s1",
    )!;
    expect((state.data.form as Record<string, unknown>).odometer).toBe("42");
    expect(reduceMessages([...messages, { version: "1.0", deleteSurface: { surfaceId: "s1" } }], "s1")).toBeNull();
  });

  it("blocks submit until required fields are filled, then sends resolved context once", () => {
    const onAction = vi.fn();
    render(<A2uiSurface surfaceId="s1" messages={messages} interactive onAction={onAction} />);
    fireEvent.click(screen.getByText("Save"));
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.getByText(/Please fill in: odometer/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Odometer"), { target: { value: "12000" } });
    fireEvent.click(screen.getByLabelText("Under warranty"));
    fireEvent.click(screen.getByText("Save"));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "event", name: "submit_form", context: { odometer: "12000", warranty: true } }),
    );
    expect(screen.getByText("Submitted")).toBeTruthy();
  });

  it("ignores components outside the approved catalog and is read-only when not interactive", () => {
    const { container } = render(<A2uiSurface surfaceId="s1" messages={messages} interactive={false} onAction={() => {}} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect((screen.getByLabelText("Odometer") as HTMLInputElement).disabled).toBe(true);
  });
});

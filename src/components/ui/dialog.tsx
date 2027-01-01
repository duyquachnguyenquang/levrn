"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DialogGuardContextValue {
  isDirty: () => boolean;
  markDirty: () => void;
  clearDirty: () => void;
  promptCloseIfDirty: () => boolean;
  disableUnsavedGuard: boolean;
}

const DialogGuardContext = React.createContext<DialogGuardContextValue | null>(null);

function isSearchOrIgnoredField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return true;
  if (target.closest("[data-no-dirty-guard='true']")) return true;
  if (target instanceof HTMLInputElement) {
    if (target.type === "search" || target.type === "hidden") return true;
    const ph = (target.placeholder || "").toLowerCase();
    if (ph.includes("tìm") || ph.includes("search")) return true;
    return false;
  }
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
    return false;
  }
  return true;
}

interface DialogProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root> {
  /** Tắt cơ chế cảnh báo mất dữ liệu nếu pop-up không cần bảo vệ */
  disableUnsavedGuard?: boolean;
  /** Cờ tùy chọn để component cha chủ động báo form đang có thay đổi chưa lưu */
  isDirty?: boolean;
}

const Dialog = ({
  open,
  onOpenChange,
  disableUnsavedGuard = false,
  isDirty: externalDirty,
  children,
  ...props
}: DialogProps) => {
  const dirtyRef = React.useRef(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  // Reset trạng thái dirty mỗi khi mở/đóng pop-up từ component cha
  React.useEffect(() => {
    dirtyRef.current = false;
    if (!open) {
      setConfirmOpen(false);
    }
  }, [open]);

  const checkDirty = React.useCallback(() => {
    if (disableUnsavedGuard) return false;
    return Boolean(externalDirty || dirtyRef.current);
  }, [disableUnsavedGuard, externalDirty]);

  const markDirty = React.useCallback(() => {
    if (!disableUnsavedGuard) {
      dirtyRef.current = true;
    }
  }, [disableUnsavedGuard]);

  const clearDirty = React.useCallback(() => {
    dirtyRef.current = false;
  }, []);

  const promptCloseIfDirty = React.useCallback(() => {
    if (checkDirty()) {
      setConfirmOpen(true);
      return true;
    }
    return false;
  }, [checkDirty]);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && checkDirty()) {
        setConfirmOpen(true);
        return;
      }
      if (!nextOpen) {
        dirtyRef.current = false;
      }
      onOpenChange?.(nextOpen);
    },
    [checkDirty, onOpenChange]
  );

  const handleConfirmDiscard = React.useCallback(() => {
    dirtyRef.current = false;
    setConfirmOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  const contextValue = React.useMemo<DialogGuardContextValue>(
    () => ({
      isDirty: checkDirty,
      markDirty,
      clearDirty,
      promptCloseIfDirty,
      disableUnsavedGuard,
    }),
    [checkDirty, markDirty, clearDirty, promptCloseIfDirty, disableUnsavedGuard]
  );

  return (
    <DialogGuardContext.Provider value={contextValue}>
      <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange} {...props}>
        {children}
      </DialogPrimitive.Root>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="z-[70] sm:max-w-md rounded-lg border-border/80 bg-card p-5">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold text-foreground">
              Bạn có thay đổi chưa lưu
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Các thông tin bạn đang nhập sẽ bị mất nếu đóng hộp thoại này.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-row items-center justify-end gap-2 pt-2">
            <AlertDialogCancel className="mt-0 h-9 px-3.5 rounded-md text-xs font-medium cursor-pointer">
              Tiếp tục nhập
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDiscard}
              className="h-9 px-3.5 rounded-md text-xs font-semibold cursor-pointer"
            >
              Đóng & bỏ thay đổi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DialogGuardContext.Provider>
  );
};

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(
  (
    {
      className,
      children,
      onPointerDownOutside,
      onInteractOutside,
      onEscapeKeyDown,
      onInputCapture,
      onChangeCapture,
      onSubmitCapture,
      ...props
    },
    ref
  ) => {
    const guard = React.useContext(DialogGuardContext);

    const handleFieldActivity = (e: React.SyntheticEvent) => {
      if (!guard || guard.disableUnsavedGuard) return;
      if (!isSearchOrIgnoredField(e.target)) {
        guard.markDirty();
      }
    };

    return (
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          ref={ref}
          onInputCapture={(e) => {
            onInputCapture?.(e);
            handleFieldActivity(e);
          }}
          onChangeCapture={(e) => {
            onChangeCapture?.(e);
            handleFieldActivity(e);
          }}
          onSubmitCapture={(e) => {
            onSubmitCapture?.(e);
            guard?.clearDirty();
          }}
          onPointerDownOutside={(e) => {
            onPointerDownOutside?.(e);
            if (!e.defaultPrevented && guard?.promptCloseIfDirty()) {
              e.preventDefault();
            }
          }}
          onInteractOutside={(e) => {
            onInteractOutside?.(e);
            if (!e.defaultPrevented && guard?.isDirty()) {
              e.preventDefault();
            }
          }}
          onEscapeKeyDown={(e) => {
            onEscapeKeyDown?.(e);
            if (!e.defaultPrevented && guard?.promptCloseIfDirty()) {
              e.preventDefault();
            }
          }}
          className={cn(
            "fixed left-[50%] top-[50%] z-50 grid grid-cols-[minmax(0,1fr)] w-[calc(100vw-2rem)] sm:w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-border/80 bg-card p-6 shadow-sm duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-lg max-h-[90vh] overflow-y-auto",
            className
          )}
          {...props}
        >
          {children}
          <DialogPrimitive.Close className="absolute right-4 top-4 h-8 w-8 rounded-md border border-border/80 bg-background flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors active:scale-95 focus:outline-none focus:ring-1 focus:ring-primary disabled:pointer-events-none cursor-pointer">
            <X className="h-4 w-4" />
            <span className="sr-only">Đóng</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPortal>
    );
  }
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-row items-center justify-end gap-2 pt-2",
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};

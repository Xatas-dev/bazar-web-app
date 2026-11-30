import { create } from 'zustand'

interface CreateSpaceDialogState {
  open: boolean
  setOpen: (open: boolean) => void
}

/** Any «Создать спейс» button opens the one CreateSpaceDialog mounted in AppLayout */
export const useCreateSpaceDialog = create<CreateSpaceDialogState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

import { Link } from "@tanstack/react-router";
import { Pencil, Sparkles, ArrowUpRight } from "lucide-react";

import { AvatarUploader } from "@/components/AvatarUploader";
import { ProfileDetailsForm } from "@/components/ProfileDetailsForm";
import { Button } from "@/components/common/EButton";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import type { Profile } from "@/lib/types";

/** Edição no próprio perfil, sem navegar até as configurações. */
export function ProfileEditDialog({ profile, userId }: { profile: Profile; userId: string }) {
  if (profile.id !== userId) return null;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" className="min-h-11 px-3 text-xs font-bold">
          <Pencil className="h-3.5 w-3.5" aria-hidden /> Editar perfil
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_1.5rem)] max-w-lg overflow-y-auto overscroll-contain rounded-2xl border-border p-4 sm:p-6">
        <DialogHeader className="pr-7 text-left">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Pencil className="h-4 w-4" aria-hidden /></span>
            Editar perfil
          </DialogTitle>
          <DialogDescription>Personalize sua identidade na Eternal. As alterações aparecem no seu perfil após salvar.</DialogDescription>
        </DialogHeader>
        <div className="[&>#foto]:mb-0 [&>#foto]:p-4">
          <AvatarUploader profile={profile} />
        </div>
        <ProfileDetailsForm key={profile.id} profile={profile} userId={userId} />
        <DialogClose asChild>
          <Link to="/personalizar" className="flex min-h-11 items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm transition hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Sparkles className="h-5 w-5 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1"><strong className="block">Banner e cosméticos</strong><span className="block text-xs text-muted-foreground">Bordas, molduras, títulos e itens equipados.</span></span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </DialogClose>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="w-full">Fechar</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

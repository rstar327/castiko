import ProfileEditForm from "@/components/profile/ProfileEditForm";
import ProfileLayout from "@/components/layouts/ProfileLayout";

export default function ProfileEdit() {
  return (
    <ProfileLayout activeTab="edit">
      <ProfileEditForm />
    </ProfileLayout>
  );
} 
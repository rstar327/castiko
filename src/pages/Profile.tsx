import { useParams } from "react-router-dom";
import { ProfileView } from "@/components/profile/ProfileView";

export default function Profile() {
  const { username } = useParams();

  return (
    <div className="container mx-auto py-10">
      <ProfileView username={username} />
    </div>
  );
} 
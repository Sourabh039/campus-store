// START SCREEN ("/"): the first route the app opens.
// While AuthContext checks for a saved token, show the green brand loader
// (it follows straight on from the green splash screen).
// Then: logged in -> Home, not logged in -> Login.
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { FullScreenLoader } from '../components/loaders';

export default function Index() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullScreenLoader />;
  }

  return <Redirect href={user ? '/home' : '/login'} />;
}

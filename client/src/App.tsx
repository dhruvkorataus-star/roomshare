import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MessagesProvider } from './context/MessagesContext';
import Layout from './components/Layout';
import Browse from './pages/Browse';
import EditListing from './pages/EditListing';
import ListingDetail from './pages/ListingDetail';
import Conversation from './pages/Conversation';
import Login from './pages/Login';
import Messages from './pages/Messages';
import MyListings from './pages/MyListings';
import PostListing from './pages/PostListing';
import Signup from './pages/Signup';

export default function App() {
  return (
    <AuthProvider>
      <MessagesProvider>
        <BrowserRouter>
          <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Browse />} />
            <Route path="/listings/:id" element={<ListingDetail />} />
            <Route path="/listings/:id/edit" element={<EditListing />} />
            <Route path="/post" element={<PostListing />} />
            <Route path="/my-listings" element={<MyListings />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/messages/:id" element={<Conversation />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </MessagesProvider>
    </AuthProvider>
  );
}

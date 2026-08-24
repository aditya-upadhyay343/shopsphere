import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MapPin, KeyRound, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { user: updated } = await authService.updateMe({ name, phone });
      updateUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="container-page py-6 max-w-2xl space-y-6">
      <h1 className="text-xl font-bold text-gray-900">My Profile</h1>

      <div className="card p-5">
        <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
          <User size={18} /> Personal Information
        </h3>
        <form onSubmit={handleProfileSave} className="space-y-3">
          <div>
            <label className="text-xs text-gray-500">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="text-xs text-gray-500">Email</label>
            <input value={user?.email} disabled className="input bg-gray-50 text-gray-500" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
          <KeyRound size={18} /> Change Password
        </h3>
        <form onSubmit={handlePasswordChange} className="space-y-3">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current Password"
            required
            className="input"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password (min 6 characters)"
            required
            minLength={6}
            className="input"
          />
          <button type="submit" disabled={savingPassword} className="btn-primary">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      <Link to="/addresses" className="card p-5 flex items-center justify-between hover:shadow-md transition-shadow">
        <span className="font-semibold text-gray-800 flex items-center gap-2">
          <MapPin size={18} /> Manage Addresses
        </span>
        <span className="text-brand-600 text-sm">View →</span>
      </Link>
    </div>
  );
};

export default Profile;

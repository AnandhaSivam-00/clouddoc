import { Activity, FC } from 'react'
import { motion, Variants } from "motion/react"
import { FolderBackIcon, FolderFrontIcon, GlassFileIcon, GlassImageIcon, GlassVideoIcon, ShieldIcon } from '../assets/Icons/Icons';

type Props = {
    folderSize?: number; 
    iconSize?: number;
    displayFooter?: boolean;
}

const ComponentLoadingAnimation: FC<Props> = ({ folderSize = 128, iconSize = 56, displayFooter = true }) => {
    // Dynamic scale multipliers based on folder size
    const popDistanceX = folderSize * 0.66;
    const popDistanceY = folderSize * 0.55;
    const popCenterY = folderSize * 0.75;
    const hiddenY = folderSize * 0.3;

    // Dynamic shield size and positioning
    const shieldSize = folderSize * 0.28;
    const shieldBottom = (folderSize + 50) * 0.125;
    const shieldRight = folderSize * 0.09;

    // Physics settings for Motion spring
    const springConfig = {
        type: "spring" as const,
        stiffness: 400,
        damping: 15,
        mass: 1,
        repeat: Infinity,
        repeatType: "reverse" as const,
        repeatDelay: 1.5,
    };

    // Base animation variants for the icons
    const popVariants: Variants = {
        hidden: {
            opacity: 0,
            scale: 0.3,
            y: hiddenY,
            x: 0,
            rotate: 0
        },
        visible: (custom) => ({
            opacity: 1,
            scale: 1,
            y: custom.y,
            x: custom.x,
            rotate: custom.rotate,
            transition: springConfig,
        }),
    };

    // Animation variants for the folder base to pulse in sync
    const folderVariants: Variants = {
        hidden: { scale: 1 },
        visible: {
            scale: 1.05,
            transition: {
                type: "spring" as const,
                stiffness: 300,
                damping: 20,
                repeat: Infinity,
                repeatType: "reverse" as const,
                repeatDelay: 1.5,
            }
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center">
            <div className="text-center flex-1 self-center flex flex-col items-center justify-center">
                <motion.div
                    className="relative flex items-center justify-center mx-auto"
                    style={{ width: folderSize * 1.5, height: folderSize * 1.5 }}
                    variants={folderVariants}
                    initial="hidden"
                    animate="visible"
                >
                    <div className="absolute inset-0 flex items-center justify-center z-10 drop-shadow-xl">
                        <FolderBackIcon width={folderSize} height={folderSize} uid={`folder-back-${folderSize}`} />
                    </div>

                    <motion.div
                        className="absolute z-20 drop-shadow-lg"
                        custom={{ x: -popDistanceX, y: -popDistanceY, rotate: -25 }}
                        variants={popVariants}
                    >
                        <GlassFileIcon width={iconSize} height={iconSize} uid={`file-icon-${folderSize}`} />
                    </motion.div>

                    <motion.div
                        className="absolute z-20 drop-shadow-lg"
                        custom={{ x: 0, y: -popCenterY, rotate: 0 }}
                        variants={popVariants}
                    >
                        <GlassImageIcon width={iconSize} height={iconSize} uid={`image-icon-${folderSize}`} />
                    </motion.div>

                    <motion.div
                        className="absolute z-20 drop-shadow-lg"
                        custom={{ x: popDistanceX, y: -popDistanceY, rotate: 25 }}
                        variants={popVariants}
                    >
                        <GlassVideoIcon width={iconSize} height={iconSize} uid={`video-icon-${folderSize}`} />
                    </motion.div>

                    <div className="absolute inset-0 flex items-center justify-center z-30 drop-shadow-md pointer-events-none">
                        <div className="relative" style={{ width: folderSize, height: folderSize }}>
                            <FolderFrontIcon width={folderSize} height={folderSize} uid={`folder-front-${folderSize}`} />

                            <div
                                className="absolute drop-shadow-md"
                                style={{ bottom: shieldBottom, right: shieldRight }}
                            >
                                <ShieldIcon width={shieldSize} height={shieldSize} uid={`shield-icon-${folderSize}`} />
                            </div>
                        </div>
                    </div>
                </motion.div>
                <p className="text-white/80">Initializing Secure File Portal...</p>
            </div>

            <Activity mode={displayFooter ? 'visible' : 'hidden'}>
                <div className="w-full h-12 text-center">
                    <span className='text-white'>Made with ❤️ by the Brix Team</span>
                </div>
            </Activity>
        </div>
    )
}

export default ComponentLoadingAnimation